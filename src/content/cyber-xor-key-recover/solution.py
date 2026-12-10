from collections import Counter


def xor_bytes(data, key):
    """XOR data with key repeated to the same length."""
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))


# rough frequencies of English text, space included (per 1000 characters)
FREQ = {c: f for c, f in zip(b" etaoinshrdlcumwfgypbvkjxqz",
                             [190, 102, 73, 66, 61, 57, 57, 52, 50, 48, 35, 33, 23, 23, 20,
                              19, 18, 16, 16, 15, 12, 8, 6, 1, 1, 1, 1])}


def byte_score(b):
    if 65 <= b <= 90:
        b += 32
    if b in FREQ:
        return FREQ[b]
    if 32 <= b < 127 or b in (9, 10, 13):
        return 1
    return -100  # control bytes and high bytes are rare in text


SCORE = [byte_score(b) for b in range(256)]


def english_score(data):
    return sum(SCORE[b] for b in data)


def hamming(a, b):
    return sum(bin(x ^ y).count("1") for x, y in zip(a, b))


def guess_key_sizes(data, max_key_len):
    scores = []
    for size in range(2, max_key_len + 1):
        blocks = [data[i:i + size] for i in range(0, len(data) - size + 1, size)][:16]
        if len(blocks) < 2:
            continue
        pairs = [(blocks[i], blocks[j]) for i in range(len(blocks)) for j in range(i + 1, len(blocks))]
        d = sum(hamming(a, b) for a, b in pairs) / len(pairs) / size
        scores.append((d, size))
    scores.sort()
    return [s for _, s in scores[:4]]


def best_single_byte(column):
    counts = Counter(column)  # score each guess from the byte histogram, not the whole column
    return max(range(256), key=lambda k: sum(n * SCORE[b ^ k] for b, n in counts.items()))


def shortest_period(key):
    for p in range(1, len(key) + 1):
        if len(key) % p == 0 and key == key[:p] * (len(key) // p):
            return key[:p]
    return key


def recover_key(ciphertext, max_key_len=40):
    candidates = set(guess_key_sizes(ciphertext, max_key_len)) | {1}
    results = []
    for size in sorted(candidates):
        key = bytes(best_single_byte(ciphertext[i::size]) for i in range(size))
        key = shortest_period(key)
        results.append((english_score(xor_bytes(ciphertext, key)), key))
    top = max(s for s, _ in results)
    # a multiple of the real length can only score a little higher (by overfitting short
    # columns), so take the shortest key that is within 2% of the best score
    good = [k for s, k in results if s >= top - 0.02 * abs(top)]
    return min(good, key=len)
