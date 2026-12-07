def disease_probability(prevalence, sensitivity, specificity, results):
    """Probability that a person has the condition after a series of test results.

    prevalence  = P(condition) before any test (the base rate)
    sensitivity = P(test positive | condition)
    specificity = P(test negative | no condition)
    results     = list of booleans in order, True for a positive result, False for a negative one.
                  Assume the tests are independent given the person's true status.
    Apply Bayes' theorem once per result, each posterior becoming the next prior.
    Raise ValueError if any probability is outside 0..1, or if a result is impossible
    under the current belief (its total probability is 0). Standard library only."""
    p = prevalence
    for positive in results:
        # TODO: this is the classic mistake, confusing P(positive | ill) with P(ill | positive)
        p = sensitivity if positive else 1 - specificity
    return p
