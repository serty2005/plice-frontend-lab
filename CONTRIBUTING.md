# Contributing to the Lab

## Maintainer changes

Create a branch from `main` and open a pull request targeting `main`.

```sh
git pull --ff-only origin main
git switch -c fix/describe-the-change
```

Describe which original screen or Lab component changed, how to reproduce the result, and which checks you ran. Keep synthetic fixtures, docs, and launcher changes separate from changes to the original Cloud, Edge or Platform source. A maintainer merges accepted changes through the pull request.

When a Lab pull request changes the original frontend, a maintainer checks the source provenance and opens a separate pull request for the product. The product pull request links to the Lab pull request and undergoes the product's own checks. Keep internal links, customer data and credentials out of the public pull request.

## Candidate submissions

Candidates submit through a public pull request. Fork this repository, create a branch, and open a pull request against `main` using the template for your track — `?template=survey.md` for the Survey track or `?template=fix.md` for the Solution track. The pull request is public; keep private information out of it. Follow the [candidate guide](docs/candidate-guide.md) and the [technical assignment terms](docs/candidate-terms.md).
