def disease_probability(prevalence, sensitivity, specificity, results):
    for v in (prevalence, sensitivity, specificity):
        if not 0 <= v <= 1:
            raise ValueError("probabilities must be between 0 and 1")
    p = prevalence
    for positive in results:
        if positive:
            if_ill, if_well = sensitivity, 1 - specificity
        else:
            if_ill, if_well = 1 - sensitivity, specificity
        evidence = if_ill * p + if_well * (1 - p)
        if evidence == 0:
            raise ValueError("this result is impossible under the current belief")
        p = if_ill * p / evidence
    return p
