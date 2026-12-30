import re

SPECIAL = {"@reboot", "@yearly", "@annually", "@monthly", "@weekly", "@daily", "@midnight", "@hourly"}


def audit_crontab(text, system=False):
    """Return (line_number, sorted_reasons) for crontab lines that look like persistence.

    Strong reasons (a line is reported only if it has at least one):
      download-exec  curl/wget piped into sh/bash/dash/zsh, or sh -c "$(curl ...)"
      tmp-exec       runs a program from /tmp, /var/tmp or /dev/shm
      reverse-shell  /dev/tcp/ or /dev/udp/, or nc/ncat with -e
      base64         base64 -d / --decode / -D
      path-hijack    a PATH= line that includes /tmp, /var/tmp or /dev/shm
      invalid        an unknown @word, a bad time field, or a missing command/user
    Weak reasons, added only to reported lines: reboot (@reboot), every-minute
    (minute field * or */1), hidden-path (a path part starting with a dot).
    system=True means /etc/crontab style, with a user field before the command.
    An unescaped % ends the command: the rest is fed to it as standard input.
    """
    found = []
    for no, line in enumerate(text.splitlines(), 1):
        # TODO: no comments, env lines, time fields, user field or % handling,
        # and only one simple check.
        if "curl" in line and "| sh" in line:
            found.append((no, ["download-exec"]))
    return found
