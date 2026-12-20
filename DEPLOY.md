# Deploy KisanFrost on AWS

Prerequisites: AWS account, AWS CLI configured (`aws configure`), SAM CLI, Node 22.
Use region **ap-south-1 (Mumbai)** for everything below.

## 1. Check live weather works (1 min)
    cd backend && npm install --legacy-peer-deps && npm test && npm run smoke

## 2. Email (SES) - optional but needed for alerts
In the SES console (ap-south-1) verify a sender address or domain. While SES is in sandbox you can only send to verified addresses, so also verify your own test email. You can request production access later.

## 3. Deploy the backend
    cd backend
    sam build
    sam deploy --guided --stack-name kisanfrost-hackathon --region ap-south-1
Answers: FromEmail = your verified sender (blank = no email, sign-ups still saved); FrontendUrl = http://localhost:5173 for now; AllowedOrigin = * for now; AutoConfirm = true; accept the defaults for the rest.
Copy the **ApiUrl** output. Test: `curl <ApiUrl>/v1/health` and `curl "<ApiUrl>/v1/risk?state=PB&district=LDH&crop=wheat"`.

## 4. Deploy the frontend (AWS Amplify Hosting)
Option A, with Git: push this repo to GitHub, Amplify console > Create new app > GitHub, pick the repo (it reads `amplify.yml`), add environment variable `VITE_API_URL` = ApiUrl, deploy.
Option B, without Git:
    cd frontend && echo "VITE_API_URL=<ApiUrl>" > .env.production && npm install --legacy-peer-deps && npm run build
Zip the contents of `frontend/dist` and upload in Amplify > Deploy without Git.
After the first deploy, open your site, create an account, add a crop and check the dashboard shows 'Live district forecast'.

## 5. Lock down CORS and links
Re-run `sam deploy` (no --guided) with `--parameter-overrides FrontendUrl=https://<your-amplify-domain> AllowedOrigin=https://<your-amplify-domain> FromEmail=<sender>` (keep your other parameters).

## 6. Fill the map and track record for the demo
The schedule runs every 6 hours. Run it now:
    aws lambda invoke --function-name <PipelineFunctionName output> --region ap-south-1 --cli-binary-format raw-in-base64-out --payload '{}' out.json
For a cold-night alert demo (fake -1 C low for Ludhiana, label it as a demo): payload `'{"demoMinTempC": -1, "district": "PB#LDH"}'`.

## Accounts
Users, crops and notifications are stored in the same DynamoDB table. Signed-in sessions are HMAC-signed tokens valid for 30 days (the signing secret is in Secrets Manager). To wipe a user, they can use delete account in the API (`DELETE /v1/me`) or you can delete their `USER#...` items in the table.

## Cost and safety
Everything is pay-per-use and tiny at hackathon scale. Create an AWS Budget alert anyway. No WAF; API throttling is on (20 req/s). The HMAC secret lives in Secrets Manager but is visible in Lambda config to anyone with Lambda read access. Emails are stored in DynamoDB; unsubscribe deletes name and email.
To remove everything: `sam delete --stack-name kisanfrost-hackathon --region ap-south-1`.
