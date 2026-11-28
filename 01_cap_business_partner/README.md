# CAP : commandes de vente sur le modèle S/4HANA

Projet d'apprentissage SAP CAP (Cloud Application Programming Model), réalisé dans le cadre d'une montée en compétence **Salesforce vers SAP BTP**.

*Learning project: an SAP CAP OData V4 service modelled on the S/4HANA sales order APIs, with business rules and HTTP tests.*

## Ce que montre le projet

- Un modèle de données CDS qui reprend les noms de champs des API S/4HANA `A_BusinessPartner` et `A_SalesOrder` (`SoldToParty`, `OverallSDProcessStatus`, numéros de ligne `000010`).
- Un service OData V4 avec une action liée (`complete`).
- Des règles métier :
  - client donneur d'ordre obligatoire et existant ;
  - quantité strictement positive, déclarée par annotation (`@assert.range`) ;
  - total de commande calculé côté serveur, y compris quand une ligne est ajoutée, modifiée ou supprimée seule ;
  - commande terminée figée (409), y compris par le chemin des lignes.
- 13 tests HTTP (`cds.test` et `node:test`). Chaque règle a été vérifiée dans les deux sens : le test échoue quand on retire la règle.

## Lancer

```
npm install
npm test
npm run watch
```

Puis ouvrir `http://localhost:4004/odata/v4/sales/SalesOrders('5000001')?$expand=Items,SoldToParty`.

## Stack

SAP CAP 10 (Node.js), CDS, OData V4, SQLite en mémoire, Node 24.

Auteur : A. NDIAYE
