// The ordered course for each field: modules in the order they build on each other. Each module is a learning
// track; its challenges run from Easy to Hard. Subscribers to a field follow this as a course (#course).
import type { Domain } from './challenges'

export interface Module { track: string; why: string }

export const COURSE: Record<Domain, Module[]> = {
  dsa: [
    { track: 'Arrays & hashing', why: 'Every other structure is built on arrays and lookups. Learn to scan, count and look things up in O(1).' },
    { track: 'Stacks & queues', why: 'Two disciplined lists: last-in-first-out and first-in-first-out. They power undo, brackets and BFS.' },
    { track: 'Linked lists', why: 'Nodes and pointers: the first structure you build by hand, and the base of trees and graphs.' },
    { track: 'Searching & sorting', why: 'Binary search and merge sort teach halving the problem, the idea behind most fast algorithms.' },
    { track: 'Trees', why: 'Linked nodes with children. Recursion becomes natural here, and trees are graphs without cycles.' },
    { track: 'Balanced trees', why: 'BSTs that stay short: balance factors, rotations and red-black rules, as used in real libraries.' },
    { track: 'Heaps', why: 'Always know the smallest or largest item in log time: priority queues, top-k and scheduling.' },
    { track: 'Graphs', why: 'The general case of trees: networks, maps and dependencies with BFS, DFS and shortest paths.' },
    { track: 'Strings', why: 'Pattern search and sliding windows over text, using the arrays and hashing from module 1.' },
    { track: 'Greedy & intervals', why: 'Take the best choice now and prove it never hurts later.' },
    { track: 'Backtracking', why: 'Try, check, undo: systematic search over every option.' },
    { track: 'Dynamic programming', why: 'Solve each small problem once and build the big answer. It needs everything before it.' },
  ],
  cyber: [
    { track: 'Networking basics', why: 'Packets, ports and handshakes: every attack and defence rides on them.' },
    { track: 'Web security', why: 'The OWASP Top 10 from both sides: injection, sessions, access control.' },
    { track: 'Crypto & auth', why: 'Hashing, salting, tokens and keys: how logins and secrets are protected.' },
    { track: 'Detection & logs', why: 'Turn raw logs into alerts a SOC can act on.' },
    { track: 'Forensics', why: 'Reconstruct what happened from disks, memory and captures.' },
    { track: 'Malware analysis', why: 'Take a suspicious file apart safely: headers, entropy, signatures.' },
    { track: 'Cloud & IoT security', why: 'Leaked keys, default passwords and cloud logs.' },
  ],
  data: [
    { track: 'Data wrangling', why: 'Real data is messy. Cleaning and reshaping with pandas comes before any analysis.' },
    { track: 'Statistics', why: 'Averages, spread and tests: what the numbers really say before you model them.' },
    { track: 'Time series', why: 'Data ordered in time: smoothing, forecasting and spotting spikes.' },
    { track: 'Text & NLP', why: 'Turn text into numbers: tokens, n-grams and TF-IDF.' },
    { track: 'Machine learning', why: 'Train, evaluate and understand models, from scratch and with scikit-learn.' },
    { track: 'Deep learning basics', why: 'Neurons, backprop and attention in numpy, once the ML basics are solid.' },
  ],
  cloud: [
    { track: 'Identity & access', why: 'Least privilege first: most cloud breaches start with too much access.' },
    { track: 'Networking & resilience', why: 'Firewall rules, failover and the uptime you can promise.' },
    { track: 'Infrastructure as code', why: 'Configs that deploy the same way every time, checked before they ship.' },
    { track: 'Cost & scale', why: 'Autoscaling and reading the bill: run what you need, pay for what you use.' },
  ],
}
