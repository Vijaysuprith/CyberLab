def check_deployment(manifest):
    """Review a Kubernetes Deployment before it goes to the cluster.

    manifest is the dict you get from parsing the YAML file.
    Return a sorted list of problem codes; an empty list means it passes.

    Codes: "not-a-deployment", "replicas", "selector", and per container
    "image-tag:<name>", "resources:<name>", "liveness:<name>",
    "readiness:<name>", "run-as-root:<name>".
    """
    problems = []
    spec = manifest.get("spec", {})
    if spec.get("replicas", 1) < 2:
        problems.append("replicas")
    for c in spec.get("template", {}).get("spec", {}).get("containers", []):
        if c.get("image", "").endswith(":latest"):
            problems.append("image-tag:" + c.get("name", "?"))
        # TODO: resources, probes, runAsNonRoot and the selector are not checked yet
    return sorted(problems)
