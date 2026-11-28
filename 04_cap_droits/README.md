# CAP : droits d'accès sur un service de contrats

Projet d'apprentissage SAP CAP, suite des leçons 2 et 3. Le service de contrats est protégé à quatre niveaux : connexion, rôles, restriction par enregistrement et règle métier liée au rôle.

*Learning project: SAP CAP authorization with `@requires`, `@restrict` (role and instance-based) and a role-dependent business rule, covered by HTTP tests with mocked users.*

## Ce que montre le projet

- Connexion obligatoire sur tout le service (`@requires: 'authenticated-user'`).
- Rôles `Commercial` et `Responsable` déclarés avec `@restrict` : ce qui n'est pas accordé est refusé.
- Restriction par enregistrement : un commercial ne lit que les contrats qu'il a créés (`where: 'createdBy = $user'`), et le contrat d'un collègue répond 404.
- Règle métier liée au rôle : au-delà de 1000 MWh, seul un responsable engage le volume (`req.user.is`).
- Utilisateurs simulés limités au développement, avec le joker `'*'` désactivé.
- Piège documenté : CAP exécute les handlers `before` en parallèle ; les contrôles dépendants sont enchaînés dans un seul handler.
- 23 tests HTTP, avec un délai maximal par test. Les règles clés ont été vérifiées dans les deux sens.

## Utilisateurs de test

| Utilisateur | Rôle |
|---|---|
| `claire`, `karim` | Commercial |
| `rose` | Responsable |
| `invite` | aucun |

Mot de passe vide, authentification basic.

## Lancer

```
npm install
npm test
npm run watch
```

## Origine du contrat d'API

Le fichier `srv/external/API_BUSINESS_PARTNER.edmx` provient du dépôt d'exemples SAP [`SAP-archive/cloud-cap-risk-management`](https://github.com/SAP-archive/cloud-cap-risk-management) (branche `ext-service-add-consumption`), publié sous licence Apache 2.0.

## Stack

SAP CAP 10 (Node.js), CDS, OData V2 et V4, authentification simulée, SQLite en mémoire, Node 24.

Auteur : A. NDIAYE
