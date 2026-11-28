# Cloud Integration : scripts Groovy testés en local

Projet d'apprentissage pour la certification SAP Integration Developer (épreuve pratique). Deux scripts Groovy écrits comme dans un vrai flux d'intégration (iFlow) de SAP Cloud Integration, avec un banc d'essai qui les exécute hors tenant.

*Learning project: SAP Cloud Integration Groovy scripts (Message body, headers and properties; JSON and XML processing) unit-tested locally with a minimal training stub of the Message class.*

## Les scripts

| Script | Rôle dans un iFlow |
|---|---|
| `preparer_lecture_business_partner.groovy` | Reçoit l'événement S/4HANA `BusinessPartner.Changed` (CloudEvents), place le numéro dans une propriété lue par l'adaptateur OData, renseigne l'en-tête `SAP_ApplicationID` pour la supervision, et marque à ignorer les autres événements pour le routeur |
| `commande_s4_vers_salesforce.groovy` | Transforme une commande de vente S/4HANA (XML) en commande Salesforce (JSON) : correspondance des statuts, total en `BigDecimal` au centime près, en-tête `Content-Type` |

## Ce que montre le projet

- La signature attendue par Cloud Integration : `Message processData(Message message)`.
- Lecture du corps sous la forme voulue (`getBody(String)`), écriture des en-têtes et des propriétés.
- `JsonSlurper`, `JsonOutput`, `XmlSlurper`.
- Le piège des variables de script : sans `@Field`, une constante déclarée en haut du script est invisible dans `processData`.
- Erreurs explicites (`IllegalStateException`) pour que l'iFlow parte en traitement d'erreur avec un message clair.
- 9 tests. Chaque règle a été vérifiée dans les deux sens.

## Lancer les tests

Prérequis : Java 17 ou plus, et les jars Groovy 4.0.24 (`groovy`, `groovy-json`, `groovy-xml`, depuis Maven Central) dans `../_outils/groovy-4.0.24/`.

```
powershell -File lancer-tests.ps1
```

## Limite

`stubs/.../Message.groovy` est une **classe d'entraînement** qui reproduit la partie utile de l'objet `Message` de Cloud Integration. Ce n'est pas la bibliothèque de SAP : dans un tenant, c'est l'environnement d'exécution qui fournit la vraie classe.

Auteur : A. NDIAYE
