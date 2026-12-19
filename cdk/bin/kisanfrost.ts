#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { KisanFrostStack } from '../lib/kisanfrost-stack';

const app = new cdk.App();

new KisanFrostStack(app, 'KisanFrostStack-dev', {
  environment: 'dev',
  operatorEmail: 'yesha0209@gmail.com', // replace with your email
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: 'ap-southeast-2',
  },
});
