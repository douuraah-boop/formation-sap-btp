using formation.contrats as c from '../db/schema';
using { API_BUSINESS_PARTNER as s4 } from './external/API_BUSINESS_PARTNER';
using from './external/API_BUSINESS_PARTNER-events';

service ContractService @(path: '/odata/v4/contracts') {

  // Vue réduite du Business Partner S/4HANA : seuls ces champs sortent du service.
  @readonly
  entity Customers as projection on s4.A_BusinessPartner {
    key BusinessPartner,
        BusinessPartnerCategory,
        BusinessPartnerFullName,
        SearchTerm1,
        BusinessPartnerIsBlocked
  };

  entity Contracts as projection on c.Contracts;
}
