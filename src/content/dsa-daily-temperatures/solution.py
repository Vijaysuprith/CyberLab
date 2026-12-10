def days_until_warmer(temps):
    answer = [0] * len(temps)
    waiting = []                   # days still waiting for a warmer day; their temps never rise up the stack
    for i, t in enumerate(temps):
        while waiting and t > temps[waiting[-1]]:
            j = waiting.pop()
            answer[j] = i - j
        waiting.append(i)
    return answer
