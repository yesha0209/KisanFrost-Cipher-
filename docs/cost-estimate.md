# KisanFrost — Cost Estimate (ap-south-1, Mumbai)

All prices in USD. Assumes nightly pipeline + daily alerts for MEDIUM and HIGH risk subscribers only (~40% of subscribers on any given night).

## 10,000 Subscribers

| Service | Usage | Monthly Cost |
|---|---|---|
| Lambda | ~300K invocations/month, 256MB, avg 500ms | ~$0.50 |
| DynamoDB | ~5M read/write units/month | ~$3.00 |
| API Gateway | ~500K requests/month | ~$0.50 |
| SES | ~4,000 emails/month (alerts + opt-in) | ~$0.40 |
| Bedrock (Claude Haiku) | ~200 unique combinations cached | ~$0.10 |
| Step Functions | ~300 state transitions/night | ~$0.01 |
| SQS | ~4,000 messages/month | ~$0.01 |
| CloudWatch | Logs + metrics + alarms | ~$2.00 |
| KMS | ~50K API calls/month | ~$0.50 |
| **Total** | | **~$7/month** |

## 100,000 Subscribers

| Service | Usage | Monthly Cost |
|---|---|---|
| Lambda | ~3M invocations/month | ~$5.00 |
| DynamoDB | ~50M read/write units/month | ~$25.00 |
| API Gateway | ~5M requests/month | ~$5.00 |
| SES | ~40,000 emails/month | ~$4.00 |
| Bedrock (Claude Haiku) | ~200 combinations (same cache) | ~$0.10 |
| Step Functions | ~3,000 state transitions/night | ~$0.10 |
| SQS | ~40,000 messages/month | ~$0.02 |
| CloudWatch | | ~$5.00 |
| KMS | ~500K API calls/month | ~$2.50 |
| **Total** | | **~$47/month** |

## 1,000,000 Subscribers

| Service | Usage | Monthly Cost |
|---|---|---|
| Lambda | ~30M invocations/month | ~$50.00 |
| DynamoDB | ~500M read/write units/month | ~$250.00 |
| API Gateway | ~50M requests/month | ~$50.00 |
| SES | ~400,000 emails/month | ~$40.00 |
| Bedrock | Same cache — negligible | ~$0.10 |
| Step Functions | ~30,000 transitions/night | ~$1.00 |
| SQS | ~400,000 messages/month | ~$0.20 |
| CloudWatch | | ~$20.00 |
| KMS | ~5M API calls/month | ~$15.00 |
| **Total** | | **~$426/month** |

## Key Cost Observations

- **Bedrock cost is nearly flat** regardless of subscriber count because advisory text is cached by (crop, state, riskLevel, language, guidanceVersion). With 6 crops × 36 states × 2 risk levels × 9 languages = ~3,888 max combinations, the entire cache costs under $2.
- **DynamoDB dominates** at scale — consider enabling DAX caching for the risk and metadata endpoints at 1M+ subscribers.
- **SES is the cheapest** email provider at this scale — $0.10 per 1,000 emails after the first 62,000 free tier emails/month.
- **Pipeline completes in <30 minutes** for 100,000 subscribers: 20 districts × 10 concurrent weather fetches = 2 batches × ~2 minutes = ~4 minutes total pipeline time.
