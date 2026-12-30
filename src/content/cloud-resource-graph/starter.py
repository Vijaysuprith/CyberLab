def plan(resources):
    """Order infrastructure changes by their dependencies.

    resources: {name: [names it depends on]}, for example
               {"aws_instance.web": ["aws_subnet.app", "aws_security_group.web"], ...}

    Return {"create": [...], "destroy": [...], "waves": [[...], ...]}:
      create:  every resource after everything it depends on; when several are ready,
               take the alphabetically smallest first
      destroy: the exact reverse of create (dependents go before what they depend on)
      waves:   groups that can be created in parallel; a resource is in wave k when the
               longest chain of dependencies below it has k links; each wave sorted
    Raise ValueError for a dependency on an unknown resource, and ValueError with a
    message starting "cycle: " that names the loop (like "cycle: a -> b -> a") if the
    dependencies form a cycle.
    """
    # TODO: this ignores dependencies completely
    order = sorted(resources)
    return {"create": order, "destroy": order[::-1], "waves": [order]}
