// Algorithm Lab, set C: machine learning (k-means, gradient descent) and cloud (load balancing, autoscaling).
import type { Visual } from './kit'
import { KMeansLab, GradientDescentLab } from './datalab'
import { LoadBalancerLab, AutoscalerLab } from './cloudlab'

export const SET_C: Visual[] = [
  {
    id: 'kmeans',
    title: 'k-means clustering',
    field: 'data',
    group: 'Machine learning',
    summary: 'Drop k centroids, colour every point by its nearest one, move each centroid to the middle of its points, repeat until nothing changes.',
    how: [
      'k-means groups unlabelled points into k clusters. You choose k. Each cluster is described by one point, its centroid (the diamond), and every data point belongs to whichever centroid is nearest.',
      'Start by picking k starting centroids; here we copy k random points. Then repeat two steps. Assign: colour each point by its nearest centroid. Update: move each centroid to the mean (average x, average y) of the points it owns.',
      'Each step can only lower the inertia, the sum of squared distances from points to their own centroid, so the loop always stops: eventually no point changes cluster. But it stops at a local best. A different start can end somewhere worse, which is why libraries run it several times (and use the smarter k-means++ start) and keep the lowest inertia.',
      'k-means assumes round, similar-sized blobs and uses straight-line distance, so features must be on the same scale. On a ring around a centre it cuts the ring in half instead of separating the two shapes: try the Ring preset. To choose k, plot the final inertia for k = 1, 2, 3, ... and look for the "elbow" where it stops dropping fast.',
    ],
    complexity: { time: 'O(n · k · d) per iteration for n points in d dimensions; usually only a few iterations', space: 'O(n + k) for assignments and centroids' },
    uses: ['Customer segmentation: grouping shoppers by spending and visit patterns', 'Colour quantisation: shrinking an image to k colours by clustering its pixels', 'A quick first look at unlabelled data, and the "vector quantisation" step inside many larger ML systems'],
    practise: ['ml-standard-scaler', 'ml-knn', 'data-zscore-flag'],
    Component: KMeansLab,
  },
  {
    id: 'gradient-descent-line',
    title: 'Gradient descent fitting a line',
    field: 'data',
    group: 'Machine learning',
    summary: 'Start with a flat line and roll downhill on the error surface. Change the learning rate to see a crawl, a smooth fit, and a blow-up.',
    how: [
      'We want the line y = w·x + b that fits the points best. "Best" means the smallest loss, here the mean squared error: the average of the squared vertical gaps (red lines) between each point and the line.',
      'The gradient says which way the loss goes up fastest if you nudge w or b. Gradient descent steps the opposite way: w = w − lr·dL/dw and b = b − lr·dL/db, where lr is the learning rate, the step size. Repeat until the loss stops falling.',
      'The learning rate matters most. Too small and every step is tiny, so after 50 steps the line is still far off. Just right and the loss drops quickly to the best possible line (the dashed one, found here with the exact formula for comparison). Too large and each step jumps past the bottom of the valley to a steeper spot on the other side, so the next jump is bigger still: the loss explodes. That is divergence.',
      'x is scaled to 0..1 on purpose. How big a rate is safe depends on the size of the inputs, so unscaled features (say, salaries in lakhs next to ages) force a tiny rate. Scaling features first, for example with a standard scaler, lets one learning rate work for all of them. The same loop, with more weights, trains neural networks.',
    ],
    complexity: { time: 'O(n · d) per step for n points and d features', space: 'O(d) for the weights' },
    uses: ['Training linear and logistic regression on data too big for the exact formula', 'Training neural networks (with variants such as stochastic gradient descent and Adam)', 'Tuning any model whose error can be differentiated, from recommendation systems to image classifiers'],
    practise: ['ml-gradient-descent', 'ml-linear-regression', 'data-ols-line', 'ml-standard-scaler'],
    Component: GradientDescentLab,
  },
  {
    id: 'load-balancer',
    title: 'Load balancer: round robin vs least connections',
    field: 'cloud',
    group: 'Scaling & traffic',
    summary: 'Send the same stream of requests through two policies and watch round robin pile long jobs onto one server while least connections spreads them.',
    how: [
      'A load balancer sits in front of several identical servers and decides which one handles each new request. Here each server can work on 2 requests at a time; extra requests wait in that server\'s queue.',
      'Round robin hands requests out in turn: S1, S2, S3, S1, ... It needs no information about the servers and is perfectly fair when every request costs the same (try "All equal").',
      'Least connections sends each request to the server with the fewest active plus queued requests right now. It costs a little bookkeeping, but it reacts to reality: if one server is stuck with long requests, new work goes elsewhere. With "Every 3rd is long" and 3 servers, round robin sends every long request to S1 and requests start queueing; least connections never makes anyone wait.',
      'At the end the table compares both policies on the same input: the most connections any one server had, the total and longest waiting time, and when the last request finished. Real balancers add health checks (skip dead servers) and weights (send more to bigger servers).',
    ],
    complexity: { time: 'Round robin O(1) per request; least connections O(s) for s servers (O(log s) with a heap)', space: 'O(s) counters' },
    uses: ['NGINX upstreams (round robin by default, least_conn as an option) and HAProxy (roundrobin, leastconn)', 'Cloud load balancers such as AWS Elastic Load Balancing spreading traffic across instances', 'Kubernetes Services spreading traffic across pods'],
    practise: ['cloud-sla-math', 'cloud-k8s-deployment', 'cloud-autoscale-decision'],
    Component: LoadBalancerLab,
  },
  {
    id: 'autoscaler',
    title: 'Autoscaler: target tracking over a day',
    field: 'cloud',
    group: 'Scaling & traffic',
    summary: 'Watch an autoscaler add servers as traffic climbs and remove them as it falls, using the same formula as the Kubernetes Horizontal Pod Autoscaler.',
    how: [
      'An autoscaler keeps a metric, here average CPU per server, near a target such as 60%. Each step it measures utilisation = load ÷ servers and computes desired = ceil(servers × utilisation ÷ target), kept between a minimum and a maximum. This is the rule the Kubernetes Horizontal Pod Autoscaler documents.',
      'If utilisation ÷ target is within 10% of 1, it does nothing. That tolerance stops it flapping up and down on small wiggles. New servers take a step to boot, so a scale-out only helps from the next step on.',
      'Adding servers is urgent, removing them is not. After any scaling action it waits a cooldown before scaling in, so a short dip does not throw away servers you will need again a minute later. Set the cooldown to 0 and compare.',
      'Sudden spikes, like a college fest night, can still overload the servers for a step (red column) because scaling reacts after the fact. A lower target or a higher minimum gives more headroom but costs more server-hours; the end summary counts both.',
    ],
    complexity: { time: 'O(1) per decision', space: 'O(1): the current count and the time of the last scaling action' },
    uses: ['Kubernetes Horizontal Pod Autoscaler scaling pods on CPU or custom metrics', 'AWS EC2 Auto Scaling target-tracking policies (and the Azure and Google Cloud equivalents)', 'Serverless platforms scaling instances up and down with request load'],
    practise: ['cloud-autoscale-decision', 'cloud-bill-estimate', 'cloud-k8s-deployment'],
    Component: AutoscalerLab,
  },
]
