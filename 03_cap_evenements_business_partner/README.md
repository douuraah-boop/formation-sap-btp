# CAP : réagir aux événements métier de S/4HANA

Projet d'apprentissage SAP CAP, suite de la leçon 2. Quand un Business Partner est modifié dans S/4HANA, l'événement standard `sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1` est reçu, le client est relu par l'API et son nom est mis à jour sur tous ses contrats.

*Learning project: an SAP CAP service subscribing to the standard S/4HANA Business Partner events, re-reading the partner through the API and refreshing local contracts idempotently.*

## Ce que montre le projet

- Déclaration des événements S/4HANA en complément du contrat d'API importé (`extend service ... with`, `@topic`).
- Abonnement « agnostique » avec `s4.on('BusinessPartner.Changed')` : même code avec le simulateur local et avec SAP Event Mesh.
- Traitement d'une notification qui ne porte que la clé : relecture par l'API, mise à jour en une requête, idempotente.
- Erreur relancée pour permettre une nouvelle livraison par la messagerie, avec trace dans le journal.
- 13 tests HTTP : ceux de la leçon 2 et deux tests d'événements. Le test du renommage échoue quand on retire l'abonnement.

## Lancer

```
npm install
npm test
npm run watch
```

## Origine du contrat d'API

Le fichier `srv/external/API_BUSINESS_PARTNER.edmx` provient du dépôt d'exemples SAP [`SAP-archive/cloud-cap-risk-management`](https://github.com/SAP-archive/cloud-cap-risk-management) (branche `ext-service-add-consumption`), publié sous licence Apache 2.0.

## Stack

SAP CAP 10 (Node.js), CDS, OData V2 et V4, événements métier S/4HANA (CloudEvents), SQLite en mémoire, Node 24.

Auteur : A. NDIAYE
