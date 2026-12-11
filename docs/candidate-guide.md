# Candidate guide

Install Node.js 24 and run `npm ci`, then `npm run dev`. Open the local launcher and choose Cloud, Edge or Platform. The applications use synthetic data. Use Reset data to restore a session and Request log to inspect mock requests.

The Cloud launch briefs in [the catalog](launches.md) describe the problem, inputs, actions, edge cases, observed and expected behavior, and improvement criteria. Use the specified fixture and viewport when reproducing a brief; choose your own approach to the solution.

Explore the available screens and trace observations into the source. Each Edge launch comes with a structured brief (problem, input data, edge cases, observed current behaviour, expected behaviour and improvement criteria) that frames the exercise and sets what "better" means — it does not give you the fix. Choose one track:

- **Survey:** describe several findings. For each, include the screen and reproduction steps, a screenshot, file and line, why it matters, a direction for improvement and an estimate of scope.
- **Solution:** choose one problem and address it end to end. Describe its cause, your solution and alternatives, checks and limitations; include before and after screenshots where applicable.

Fork the public repository, create a branch, and open a pull request against `main` using the template for your track. The pull request is public; do not include private information. We assess the completeness of your submission and your approach to investigation and communication. There are no model answers.
