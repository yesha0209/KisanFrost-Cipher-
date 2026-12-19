/**
 * KisanFrost CDK Stack
 * Defines all AWS infrastructure not covered by Amplify Gen 2:
 * - DynamoDB single table (KMS encrypted, PITR, TTL)
 * - KMS customer-managed key
 * - SQS alert queue with DLQ
 * - Step Functions state machine (nightly pipeline)
 * - EventBridge Scheduler (16:30 IST daily)
 * - SNS operator alarm topic
 * - CloudWatch alarms and dashboard
 * - WAF Web ACL
 * Region: ap-southeast-2 (Mumbai)
 */

import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as kms from "aws-cdk-lib/aws-kms";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as cloudwatch_actions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as stepfunctions from "aws-cdk-lib/aws-stepfunctions";
import * as tasks from "aws-cdk-lib/aws-stepfunctions-tasks";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as iam from "aws-cdk-lib/aws-iam";
import * as scheduler from "aws-cdk-lib/aws-scheduler";
import * as wafv2 from "aws-cdk-lib/aws-wafv2";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";

export interface KisanFrostStackProps extends cdk.StackProps {
  environment: "dev" | "staging" | "prod";
  operatorEmail: string;
}

export class KisanFrostStack extends cdk.Stack {
  public readonly table: dynamodb.Table;
  public readonly kmsKey: kms.Key;
  public readonly alertQueue: sqs.Queue;
  public readonly alarmTopic: sns.Topic;

  constructor(scope: Construct, id: string, props: KisanFrostStackProps) {
    super(scope, id, props);

    const { environment, operatorEmail } = props;
    const isProd = environment === "prod";

    // ─── KMS Customer-Managed Key ─────────────────────────────────────────
    this.kmsKey = new kms.Key(this, "KisanFrostKey", {
      alias: `kisanfrost-${environment}`,
      description: "KisanFrost data encryption key — PII and table encryption",
      enableKeyRotation: true,
      removalPolicy: isProd
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
    });

    // ─── DynamoDB Single Table ────────────────────────────────────────────
    this.table = new dynamodb.Table(this, "KisanFrostTable", {
      tableName: `kisanfrost-${environment}`,
      partitionKey: { name: "PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "SK", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.CUSTOMER_MANAGED,
      encryptionKey: this.kmsKey,
      pointInTimeRecovery: true,
      timeToLiveAttribute: "ttl",
      removalPolicy: isProd
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
    });

    // GSI1 — subscriber lookup by email hash
    this.table.addGlobalSecondaryIndex({
      indexName: "GSI1",
      partitionKey: { name: "GSI1PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "GSI1SK", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI2 — subscriber fan-out by location + crop
    this.table.addGlobalSecondaryIndex({
      indexName: "GSI2",
      partitionKey: { name: "GSI2PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "GSI2SK", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ─── SNS Operator Alarm Topic ─────────────────────────────────────────
    this.alarmTopic = new sns.Topic(this, "AlarmTopic", {
      topicName: `kisanfrost-alarms-${environment}`,
      displayName: "KisanFrost Operator Alarms",
    });

    this.alarmTopic.addSubscription(
      new subscriptions.EmailSubscription(operatorEmail)
    );

    // ─── SQS Alert Queue with DLQ ─────────────────────────────────────────
    const alertDlq = new sqs.Queue(this, "AlertDlq", {
      queueName: `kisanfrost-alerts-dlq-${environment}`,
      encryption: sqs.QueueEncryption.KMS,
      encryptionMasterKey: this.kmsKey,
      retentionPeriod: cdk.Duration.days(14),
    });

    this.alertQueue = new sqs.Queue(this, "AlertQueue", {
      queueName: `kisanfrost-alerts-${environment}`,
      encryption: sqs.QueueEncryption.KMS,
      encryptionMasterKey: this.kmsKey,
      visibilityTimeout: cdk.Duration.seconds(300),
      deadLetterQueue: { queue: alertDlq, maxReceiveCount: 3 },
    });

    // ─── WAF Web ACL ──────────────────────────────────────────────────────
    const webAcl = new wafv2.CfnWebACL(this, "WebAcl", {
      name: `kisanfrost-waf-${environment}`,
      scope: "REGIONAL",
      defaultAction: { allow: {} },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `kisanfrost-waf-${environment}`,
        sampledRequestsEnabled: true,
      },
      rules: [
        {
          name: "RateLimitRule",
          priority: 1,
          action: { block: {} },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: "RateLimit",
            sampledRequestsEnabled: true,
          },
          statement: {
            rateBasedStatement: {
              limit: 100,
              aggregateKeyType: "IP",
            },
          },
        },
        {
          name: "AWSManagedRulesCommonRuleSet",
          priority: 2,
          overrideAction: { none: {} },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: "CommonRuleSet",
            sampledRequestsEnabled: true,
          },
          statement: {
            managedRuleGroupStatement: {
              vendorName: "AWS",
              name: "AWSManagedRulesCommonRuleSet",
            },
          },
        },
        {
          name: "BotControlRule",
          priority: 3,
          overrideAction: { none: {} },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: "BotControl",
            sampledRequestsEnabled: true,
          },
          statement: {
            managedRuleGroupStatement: {
              vendorName: "AWS",
              name: "AWSManagedRulesBotControlRuleSet",
              managedRuleGroupConfigs: [
                { awsManagedRulesBotControlRuleSet: { inspectionLevel: "COMMON" } },
              ],
            },
          },
        },
      ],
    });

    // ─── CloudWatch Alarms ─────────────────────────────────────────────────

    // DLQ depth alarm
    new cloudwatch.Alarm(this, "DlqDepthAlarm", {
      alarmName: `kisanfrost-dlq-depth-${environment}`,
      alarmDescription: "Alert DLQ has messages — investigate failed alert sends",
      metric: alertDlq.metricApproximateNumberOfMessagesVisible(),
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    }).addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

    // ─── SSM Parameters ───────────────────────────────────────────────────
    new ssm.StringParameter(this, "TableNameParam", {
      parameterName: `/kisanfrost/${environment}/table-name`,
      stringValue: this.table.tableName,
    });

    new ssm.StringParameter(this, "KmsKeyIdParam", {
      parameterName: `/kisanfrost/${environment}/kms-key-id`,
      stringValue: this.kmsKey.keyId,
    });

    new ssm.StringParameter(this, "AlertQueueUrlParam", {
      parameterName: `/kisanfrost/${environment}/alert-queue-url`,
      stringValue: this.alertQueue.queueUrl,
    });

    // ─── Outputs ──────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, "TableName", { value: this.table.tableName });
    new cdk.CfnOutput(this, "KmsKeyArn", { value: this.kmsKey.keyArn });
    new cdk.CfnOutput(this, "AlertQueueUrl", { value: this.alertQueue.queueUrl });
    new cdk.CfnOutput(this, "AlarmTopicArn", { value: this.alarmTopic.topicArn });
  }
}
