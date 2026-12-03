import io as _io, json as _json, sys as _sys, traceback as _tb


def __cc_run(user, tests, include_hidden):
    buf = _io.StringIO()
    old = _sys.stdout
    _sys.stdout = buf
    results = []
    err = None
    ns = {"__name__": "__solution__"}
    try:
        exec(compile(user, "solution.py", "exec"), ns)
    except Exception:
        lines = _tb.format_exc().splitlines()
        err = "\n".join([l for l in lines if "harness" not in l and "<exec>" not in l][-6:])
    if err is None:
        def __t(name, fn, hidden=False):
            if hidden and not include_hidden:
                return
            try:
                fn()
                results.append({"name": name, "ok": True, "hidden": hidden})
            except AssertionError as e:
                results.append({"name": name, "ok": False, "hidden": hidden, "msg": str(e) or "assertion failed"})
            except Exception as e:
                results.append({"name": name, "ok": False, "hidden": hidden, "msg": type(e).__name__ + ": " + str(e)})
        ns["__t"] = __t
        ns["__src"] = user
        try:
            exec(compile(tests, "tests.py", "exec"), ns)
        except Exception:
            err = "Test setup failed:\n" + _tb.format_exc().splitlines()[-1]
    _sys.stdout = old
    return _json.dumps({"stdout": buf.getvalue()[:4000], "error": err, "results": results})
