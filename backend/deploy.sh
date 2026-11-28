#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"
environment="${1:-dev}"
region="${2:-ap-south-1}"

case "$environment" in
  dev|staging|prod) ;;
  *) echo "Use dev, staging, or prod." >&2; exit 1 ;;
esac

command -v sam >/dev/null || { echo "Install AWS SAM CLI before deploying the media stack." >&2; exit 1; }
aws sts get-caller-identity --region "$region" >/dev/null

sam build --template-file aws-template.yaml
sam deploy \
  --template-file .aws-sam/build/template.yaml \
  --stack-name "harstream-stack-$environment" \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides "Environment=$environment" \
  --region "$region" \
  --resolve-s3 \
  --confirm-changeset \
  --no-fail-on-empty-changeset
