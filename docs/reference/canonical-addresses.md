# Canonical addresses

NodCord is reachable under several addresses. Each one has exactly one
job; this page is the single place that says which address is canonical
where, so links, badges and configuration do not drift apart.

| Address                                 | Canonical for                                | Notes                                                                                                                                                                  |
| --------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `https://github.com/VectoDE/NodCord`    | Source code, issues, pull requests, releases | The repository README is the project entry point; `package.json` `homepage` points here.                                                                               |
| `https://vectode.github.io/NodCord/`    | Public demo                                  | Static GitHub Pages mirror of the official web interface with clearly labelled mock data. No backend, no login, no secrets. Built from `pages/` by the Pages workflow. |
| `https://nodcord.hauknetz.de`           | Official website                             | Named in `.github/FUNDING.yml` as the project home.                                                                                                                    |
| `https://api.nodcord.hauknetz.de`       | Production REST API                          | First server entry in the OpenAPI specification (`docs/openapi.yml`), served behind authentication at `/api/v1/docs` on a running instance.                            |
| `https://stage.api.nodcord.hauknetz.de` | Staging REST API                             | Second server entry in the OpenAPI specification.                                                                                                                      |
| `https://docs.nodcord.hauknetz.de/`     | Published API documentation                  | Named in the OpenAPI description as the documentation address.                                                                                                         |

Rules that follow from this:

- README badges and links use the GitHub repository for CI, CodeQL,
  releases and licence, and the Pages address for the demo.
- The demo never links to the production API and never carries real
  credentials; it is mock data only.
- Runtime addresses of a self-hosted instance (`BASE_URL`,
  `API_BASE_URL`, `CLIENT_BASE_URL`) are deployment configuration, not
  canonical project addresses, and stay in the environment.
- Dynamic, non-secret settings (including Discord IDs and support
  links) live in the database `bot_setting` table, not in address
  configuration.
