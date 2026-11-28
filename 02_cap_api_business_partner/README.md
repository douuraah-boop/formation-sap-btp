# CAP : consommer l'API S/4HANA API_BUSINESS_PARTNER

Projet d'apprentissage SAP CAP, réalisé dans le cadre d'une montée en compétence **Salesforce vers SAP BTP**. Il reproduit le schéma d'un CRM branché sur un ERP : le contrat est géré localement, le client reste maître dans S/4HANA.

*Learning project: an SAP CAP service that consumes the standard S/4HANA OData V2 API `API_BUSINESS_PARTNER`, mocked locally and ready for the SAP API sandbox.*

## Ce que montre le projet

- Import du contrat officiel de l'API (EDMX, OData V2) avec `cds import`.
- Projection réduite sur l'entité distante `A_BusinessPartner` (5 champs exposés, lecture seule, 405 sur écriture).
- Lecture déléguée à S/4HANA : filtres et tri transmis avec la requête.
- Contrôle à la création et au changement de client d'un contrat : client existant (400) et non bloqué (409), nom recopié depuis S/4HANA.
- Gestion de panne : une erreur de S/4HANA devient un 503 lisible, tracé dans le journal.
- Trois environnements avec le même code : simulation locale (`--with-mocks`), bac à sable SAP (profil `sandbox`), vrai système via destination BTP.
- 11 tests HTTP, dont une panne simulée de S/4HANA. Les règles clés ont été vérifiées dans les deux sens.

## Lancer

```
npm install
npm test
npm run watch
```

Puis ouvrir `http://localhost:4004/odata/v4/contracts/Customers?$filter=BusinessPartnerIsBlocked eq false`.

### Bac à sable SAP

Copier `.cdsrc-private.exemple.json` en `.cdsrc-private.json`, y mettre sa clé d'API du SAP Business Accelerator Hub, puis lancer `npm run sandbox`. Ce fichier n'est jamais versionné.

## Origine du contrat d'API

Le fichier `srv/external/API_BUSINESS_PARTNER.edmx` provient du dépôt d'exemples SAP [`SAP-archive/cloud-cap-risk-management`](https://github.com/SAP-archive/cloud-cap-risk-management) (branche `ext-service-add-consumption`), publié sous licence Apache 2.0.

## Stack

SAP CAP 10 (Node.js), CDS, OData V2 et V4, SAP Cloud SDK, SQLite en mémoire, Node 24.

Auteur : A. NDIAYE
