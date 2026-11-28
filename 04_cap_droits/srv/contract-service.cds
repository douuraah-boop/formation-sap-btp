using formation.contrats as c from '../db/schema';
using { API_BUSINESS_PARTNER as s4 } from './external/API_BUSINESS_PARTNER';
using from './external/API_BUSINESS_PARTNER-events';

// Connexion obligatoire pour tout le service.
service ContractService @(path: '/odata/v4/contracts', requires: 'authenticated-user') {

  // Vue réduite du Business Partner S/4HANA, lisible par les deux rôles métier.
  @readonly
  @(restrict: [{ grant: 'READ', to: ['Commercial', 'Responsable'] }])
  entity Customers as projection on s4.A_BusinessPartner {
    key BusinessPartner,
        BusinessPartnerCategory,
        BusinessPartnerFullName,
        SearchTerm1,
        BusinessPartnerIsBlocked
  };

  // Un commercial crée des contrats et ne lit que les siens ; un responsable fait tout.
  @(restrict: [
    { grant: 'CREATE', to: 'Commercial' },
    { grant: 'READ', to: 'Commercial', where: 'createdBy = $user' },
    { grant: '*', to: 'Responsable' }
  ])
  entity Contracts as projection on c.Contracts;
}
