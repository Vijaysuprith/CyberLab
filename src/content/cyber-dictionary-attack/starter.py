import hashlib


def crack_hashes(hashes, wordlist, algo="sha256"):
    """Crack a batch of unsalted password hashes with a wordlist.

    hashes:   a list of lowercase hex digest strings (all made with `algo`).
    wordlist: a list of candidate passwords to try, in order.
    algo:     the hash name, one of "md5", "sha1" or "sha256".

    Return a dict mapping each hash that you cracked to its password.
    Hashes you cannot crack are simply left out of the dict.
    """
    # TODO: this only ever tries the first word in the wordlist, so it
    # cracks almost nothing. Hash every candidate and match them all.
    cracked = {}
    if not wordlist:
        return cracked
    guess = wordlist[0]
    digest = hashlib.new(algo, guess.encode()).hexdigest()
    for h in hashes:
        if h == digest:
            cracked[h] = guess
    return cracked
