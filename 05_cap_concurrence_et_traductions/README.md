# CAP : ETag, données traduites et listes de codes

Projet d'apprentissage SAP CAP. Trois fonctions courantes en entreprise, obtenues **sans une ligne de JavaScript**, uniquement par déclarations dans le modèle CDS.

*Learning project: optimistic concurrency with `@odata.etag`, localized data, code lists and `@assert.target`, all declarative, covered by HTTP tests.*

## Ce que montre le projet

- **Protection contre les modifications concurrentes** : `modifiedAt @odata.etag`. Une modification sans version renvoie 428, une modification basée sur une version périmée renvoie 412.
- **Données traduites** : `localized String` ; le nom de l'article suit l'en-tête `Accept-Language`, avec repli sur la langue par défaut.
- **Liste de codes** : le statut de commande s'appuie sur l'aspect standard `sap.common.CodeList` (nom et description traduits).
- **Intégrité des associations** : `@assert.target` refuse un statut ou un article inexistant (400).
- 11 tests HTTP. Chaque déclaration a été vérifiée dans les deux sens : ses tests échouent quand on la retire.

## Lancer

```
npm install
npm test
npm run watch
```

Puis ouvrir `http://localhost:4004/odata/v4/orders/SalesOrders('5000001')?$expand=Status,Material` et changer la langue du navigateur.

## Stack

SAP CAP 10 (Node.js), CDS, OData V4, SQLite en mémoire, Node 24.

Auteur : A. NDIAYE
