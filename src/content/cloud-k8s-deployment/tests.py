import copy as _copy

def __good():
    # The placement-portal API that the student team deploys for the college's training and placement cell.
    return {
        "apiVersion": "apps/v1",
        "kind": "Deployment",
        "metadata": {"name": "placement-api", "labels": {"app": "placement-api"}},
        "spec": {
            "replicas": 3,
            "selector": {"matchLabels": {"app": "placement-api"}},
            "template": {
                "metadata": {"labels": {"app": "placement-api", "tier": "backend"}},
                "spec": {
                    "securityContext": {"runAsNonRoot": True, "runAsUser": 10001},
                    "containers": [{
                        "name": "api",
                        "image": "registry.campus.example/placement-api:1.4.2",
                        "ports": [{"containerPort": 8080}],
                        "resources": {"requests": {"cpu": "250m", "memory": "256Mi"},
                                      "limits": {"cpu": "500m", "memory": "512Mi"}},
                        "livenessProbe": {"httpGet": {"path": "/healthz", "port": 8080}, "periodSeconds": 10},
                        "readinessProbe": {"httpGet": {"path": "/ready", "port": 8080}, "periodSeconds": 5},
                    }],
                },
            },
        },
    }

def __c(m, i=0):
    return m["spec"]["template"]["spec"]["containers"][i]

def t1():
    got = check_deployment(__good())
    assert got == [], f"this manifest follows every rule, so the list should be empty, got {got}"
__t("A well-written deployment passes", t1)

def t2():
    m = __good()
    del m["spec"]["replicas"]
    __c(m)["image"] = "registry.campus.example/placement-api:latest"
    got = check_deployment(m)
    assert got == ["image-tag:api", "replicas"], (
        f"expected ['image-tag:api', 'replicas'], got {got}. A missing replicas field means 1 pod, and :latest cannot be rolled back reliably")
__t("One replica and a :latest image are flagged", t2)

def t3():
    m = __good()
    del __c(m)["resources"]["limits"]
    del __c(m)["livenessProbe"]
    del __c(m)["readinessProbe"]
    got = check_deployment(m)
    assert got == ["liveness:api", "readiness:api", "resources:api"], (
        f"expected ['liveness:api', 'readiness:api', 'resources:api'], got {got}. Requests without limits, and missing probes, are problems")
__t("Missing limits and missing probes are flagged", t3)

def t4():
    m = __good()
    m["spec"]["selector"]["matchLabels"] = {"app": "placement"}
    got = check_deployment(m)
    assert got == ["selector"], f"matchLabels app=placement does not match the pod label app=placement-api, got {got}"
    m["spec"]["selector"] = {}
    got = check_deployment(m)
    assert got == ["selector"], f"an empty selector is a problem too, got {got}"
__t("Selector labels must match the pod template labels", t4)

def t5():
    m = __good()
    m["spec"]["template"]["spec"]["securityContext"] = {}
    got = check_deployment(m)
    assert got == ["run-as-root:api"], f"with no runAsNonRoot the container may run as root, got {got}"
    __c(m)["securityContext"] = {"runAsNonRoot": True}
    assert check_deployment(m) == [], "runAsNonRoot set on the container itself is enough"
    m = __good()
    __c(m)["securityContext"] = {"runAsNonRoot": False}
    got = check_deployment(m)
    assert got == ["run-as-root:api"], f"the container setting overrides the pod setting, so runAsNonRoot False is a problem, got {got}"
    m = __good()
    __c(m)["securityContext"] = {"runAsUser": 0}
    got = check_deployment(m)
    assert got == ["run-as-root:api"], f"runAsUser 0 is root, got {got}"
__t("runAsNonRoot: pod level, container level and overrides", t5, True)

def t6():
    ok = ["nginx:1.27.2", "registry.campus.example:5000/web:2.0",
          "ghcr.example/team/app@sha256:" + "a" * 64]
    bad = ["nginx", "nginx:latest", "registry.campus.example:5000/web", "registry.campus.example:5000/web:latest"]
    for img in ok + bad:
        m = __good()
        __c(m)["image"] = img
        got = check_deployment(m)
        want = [] if img in ok else ["image-tag:api"]
        assert got == want, (f"image {img!r}: expected {want}, got {got}. No tag means Kubernetes pulls 'latest'; "
                             "a :5000 before the last / is a registry port, not a tag; a @sha256 digest is pinned")
__t("Image tags: no tag, registry ports and digests", t6, True)

def t7():
    m = __good()
    side = _copy.deepcopy(__c(m))
    side["name"] = "log-shipper"
    side["image"] = "fluent-bit"
    side["resources"] = {"requests": {"cpu": "50m"}, "limits": {"cpu": "100m", "memory": "64Mi"}}
    m["spec"]["template"]["spec"]["containers"].append(side)
    m["kind"] = "Pod"
    got = check_deployment(m)
    assert got == ["image-tag:log-shipper", "not-a-deployment", "resources:log-shipper"], (
        f"check every container separately (requests need memory too), got {got}")
    assert check_deployment({}) == ["not-a-deployment", "replicas", "selector"], (
        f"an empty manifest must not crash, got {check_deployment({})}")
__t("Several containers, wrong kind and an empty manifest", t7, True)
