# Formation SAP BTP : de Salesforce à SAP CAP

Développeur Salesforce certifié, je construis un profil d'**architecte d'intégration Salesforce et SAP**. Ce dépôt trace ma progression sur SAP BTP, leçon par leçon, avec du code testé.

*Salesforce certified developer building an integration profile on SAP BTP. This repository tracks my hands-on progress with SAP CAP, lesson by lesson, with tested code.*

## Badges SAP

Badges officiels délivrés par SAP Learning, vérifiables en cliquant sur l'image.

| Badge | Cours | Niveau |
|---|---|---|
| <a href="https://badger.learning.sap.com/verify/xameg-nyfet-luced-tavas-rypig"><img src="badges/sap-integration-suite-overview.png" alt="Badge SAP Integration Suite Overview" width="110"></a> | [SAP Integration Suite Overview](https://badger.learning.sap.com/verify/xameg-nyfet-luced-tavas-rypig) (CLD900) : stratégie d'intégration, API Management, Cloud Integration, Event Mesh | Intermédiaire |
| <a href="https://badger.learning.sap.com/verify/xuryh-varuc-dupec-devin-gylif"><img src="badges/exploring-sap-platform-capabilities.png" alt="Badge Exploring SAP Platform Capabilities" width="110"></a> | [Exploring SAP Platform Capabilities](https://badger.learning.sap.com/verify/xuryh-varuc-dupec-devin-gylif) (BTP100) : architecture SAP BTP, services, développement, IA et données, sécurité | Débutant |

## Les leçons

| # | Projet | Ce qu'il montre | Tests |
|---|---|---|---|
| 1 | [`01_cap_business_partner`](01_cap_business_partner) | Service OData V4 CAP sur le modèle des commandes de vente S/4HANA : modèle CDS, action liée, règles métier, total calculé côté serveur | 13 |
| 2 | [`02_cap_api_business_partner`](02_cap_api_business_partner) | Consommation de l'API standard S/4HANA `API_BUSINESS_PARTNER` (OData V2) : import du contrat, projection distante, contrôle du client, gestion de panne, simulation locale et bac à sable SAP | 11 |
| 3 | [`03_cap_evenements_business_partner`](03_cap_evenements_business_partner) | Abonnement aux événements métier S/4HANA (`BusinessPartner.Changed`) : relecture par l'API, mise à jour idempotente des contrats, prêt pour SAP Event Mesh | 13 |
| 4 | [`04_cap_droits`](04_cap_droits) | Droits d'accès : connexion obligatoire, rôles avec `@restrict`, restriction par enregistrement, règle métier liée au rôle, utilisateurs simulés | 23 |
| 5 | [`05_cap_concurrence_et_traductions`](05_cap_concurrence_et_traductions) | Sans JavaScript : ETag contre les modifications concurrentes (428, 412), données traduites, listes de codes, intégrité des associations | 11 |
| 6 | [`06_cpi_scripts_groovy`](06_cpi_scripts_groovy) | Cloud Integration : scripts Groovy d'iFlow (événement S/4HANA, commande S/4HANA vers Salesforce) testés en local | 9 |

Chaque projet se lance avec `npm install`, `npm test` et `npm run watch`.

## Méthode

- Les noms de champs reprennent ceux des vraies API S/4HANA, pour apprendre le vocabulaire SAP en même temps que l'outil.
- Chaque règle métier est couverte par un test HTTP, et vérifiée dans les deux sens : le test échoue quand on retire la règle.
- Les données sont fictives.

## Feuille de route

- SAP Integration Suite : certification SAP Certified Associate, Integration Developer
- Modèle de vente S/4HANA, FI-CA et IS-U (secteur énergie)
- SAP CAP : certification SAP Certified Associate, Backend Developer
- Pont Salesforce et SAP : Salesforce Connect en OData, intégrations événementielles

Auteur : A. NDIAYE
