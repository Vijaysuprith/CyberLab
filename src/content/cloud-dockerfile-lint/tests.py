INTERN = """FROM python:latest
WORKDIR /app
ADD . /app
RUN apt-get update
RUN apt-get install -y libpq-dev
ENV DB_PASSWORD=fest2026
CMD ["python", "app.py"]
"""

GOOD = """# syntax=docker/dockerfile:1
FROM python:3.12-slim AS build
WORKDIR /src
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 \\
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /usr/local/lib/python3.12 /usr/local/lib/python3.12
COPY . /app
RUN useradd --create-home app
USER app
CMD ["python", "/app/app.py"]
"""

def t1():
    got = lint(INTERN)
    want = [(1, "runs-as-root"), (1, "unpinned-image"), (3, "add-instead-of-copy"), (4, "apt-update-alone"),
            (5, "apt-lists-left"), (6, "secret-in-env")]
    assert got == want, f"the intern's Dockerfile breaks every rule. Expected {want}, got {got}"
__t("Finds every problem in the intern's Dockerfile", t1)

def t2():
    got = lint(GOOD)
    assert got == [], f"a multi-stage build with pinned tags, COPY, apt cleanup and a non-root USER is clean, got {got}"
__t("A good Dockerfile has no findings", t2)

def t3():
    text = """FROM node:20-alpine
RUN apt-get update && \\
    # tools for the build
    apt-get install -y curl && \\
    rm -rf /var/lib/apt/lists/*
RUN apt-get update && \\
    apt-get install -y git
USER node
"""
    got = lint(text)
    assert got == [(6, "apt-lists-left")], (
        "a RUN spread over lines with backslashes is ONE instruction (reported at its first line), and a comment "
        f"line inside it is skipped. Only the second RUN forgets the cleanup. Got {got}")
__t("Joins backslash continuations", t3)

def t4():
    text = """FROM golang:1.22 AS builder
RUN go build -o /out/app
FROM gcr.example/distroless/static@sha256:4f1c2b
COPY --from=builder /out/app /app
USER root
FROM builder AS test
FROM scratch
COPY --from=builder /out/app /app
USER 0
"""
    got = lint(text)
    assert got == [(9, "runs-as-root")], (
        "a @sha256 digest is pinned, 'builder' is an earlier stage, scratch is not a registry image; only the "
        f"FINAL stage's user matters, and USER 0 is root. Got {got}")
__t("Multi-stage builds, digests and the final USER", t4)

def t5():
    text = """from registry.example:5000/team/api
env AWS_SECRET_ACCESS_KEY not-a-real-key
ARG GITHUB_TOKEN
ENV APP_ENV=prod LOG_LEVEL=info
ENV NAME="Fest App" Api_Key=abc
add https://downloads.example/tool.tar.gz /opt/
ADD vendor.tar.gz /opt/vendor/
ADD ["config.yml", "/etc/app/"]
USER fest:fest
"""
    got = lint(text)
    want = [(1, "unpinned-image"), (2, "secret-in-env"), (3, "secret-in-env"), (5, "secret-in-env"),
            (8, "add-instead-of-copy")]
    assert got == want, (
        "lower-case instructions count; a registry port is not a tag; the legacy 'ENV KEY value' form, ARG "
        "and mixed-case keys are checked; ADD of a URL or tar archive is allowed, but the JSON-form ADD of a "
        f"local file is not. Expected {want}, got {got}")
__t("Case, legacy ENV, registry ports and JSON form", t5, True)

def t6():
    got = lint("")
    assert got == [], f"an empty file has no instructions and nothing to report, got {got}"
    big = "FROM alpine:3.21\nUSER app\n" + "".join(f"RUN echo step {i}\n" for i in range(3000)) + "ENV X_TOKEN=1\n"
    got = lint(big)
    assert got == [(3003, "secret-in-env")], f"line numbers must stay right in a long file, got {got}"
__t("Empty files and long files", t6, True)
