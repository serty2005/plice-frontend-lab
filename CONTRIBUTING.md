# Contributing to the Lab

## Maintainer changes

Create a branch from `main` and open a pull request targeting `main`.

```sh
git pull --ff-only origin main
git switch -c fix/describe-the-change
```

Describe which original screen or Lab component changed, how to reproduce the result, and which checks you ran. Keep synthetic fixtures, docs, and launcher changes separate from changes to the original Cloud, Edge or Platform source. A maintainer merges accepted changes through the pull request.

When a Lab pull request changes the original frontend, a maintainer checks the source provenance and opens a separate pull request for the product. The product pull request links to the Lab pull request and undergoes the product's own checks. Keep internal links, customer data and credentials out of the public pull request.

## Interview assignments

Use the private submission channel your interviewer provides. Follow the [technical assignment terms](docs/candidate-terms.md) and see [how to produce a patch](README.md#check-and-submit). A public pull request is optional for assignments and requires the interviewer's agreement.
