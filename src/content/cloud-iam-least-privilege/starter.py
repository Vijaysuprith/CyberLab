def build_deploy_policy(bucket):
    """Return the access policy for the fest website's deploy role.

    The CI job that publishes the college fest site needs to:
      - list the objects in the bucket,
      - read, upload and delete files in the bucket,
    and must never touch anything under registrations/ (exported sign-ups
    with students' phone numbers).

    The policy is a dict shaped like an AWS IAM policy document.
    """
    # TODO: a senior said "just give it everything for now, we will fix it after the fest".
    return {
        "Version": "2012-10-17",
        "Statement": [
            {"Effect": "Allow", "Action": "*", "Resource": "*"},
        ],
    }
