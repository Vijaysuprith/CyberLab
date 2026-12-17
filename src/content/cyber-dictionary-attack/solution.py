import hashlib


def crack_hashes(hashes, wordlist, algo="sha256"):
    """Crack unsalted password hashes with a wordlist."""
    targets = set(hashes)
    cracked = {}
    for word in wordlist:
        digest = hashlib.new(algo, word.encode()).hexdigest()
        if digest in targets and digest not in cracked:
            cracked[digest] = word
            if len(cracked) == len(targets):
                break
    return cracked
