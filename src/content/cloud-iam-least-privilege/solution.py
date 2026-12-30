def build_deploy_policy(bucket):
    """Return a least-privilege policy for the fest website's deploy role."""
    bucket_arn = f"arn:aws:s3:::{bucket}"
    return {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "ListTheSiteBucket",
                "Effect": "Allow",
                "Action": ["s3:ListBucket"],
                "Resource": [bucket_arn],
            },
            {
                "Sid": "ManageSiteFiles",
                "Effect": "Allow",
                "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
                "Resource": [f"{bucket_arn}/*"],
            },
            {
                "Sid": "NeverTouchRegistrations",
                "Effect": "Deny",
                "Action": ["s3:*"],
                "Resource": [f"{bucket_arn}/registrations/*"],
            },
        ],
    }
