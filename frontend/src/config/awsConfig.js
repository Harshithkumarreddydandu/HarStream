const awsConfig = {
  REGION: import.meta.env.VITE_AWS_REGION || "",
  USER_POOL_ID: import.meta.env.VITE_AWS_USER_POOL_ID || "",
  USER_POOL_CLIENT_ID: import.meta.env.VITE_AWS_USER_POOL_CLIENT_ID || "",
  IDENTITY_POOL_ID: import.meta.env.VITE_AWS_IDENTITY_POOL_ID || "",
  S3_BUCKET: import.meta.env.VITE_AWS_S3_BUCKET || "",
  API_GATEWAY_URL: import.meta.env.VITE_AWS_API_GATEWAY_URL || "",
  CLOUDFRONT_URL: import.meta.env.VITE_AWS_CLOUDFRONT_URL || "",
};

export default awsConfig;