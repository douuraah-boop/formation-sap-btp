using { API_BUSINESS_PARTNER as S4 } from './API_BUSINESS_PARTNER';

// Événements métier standard de S/4HANA : simples notifications qui ne portent que le numéro du Business Partner.
extend service S4 with {
  event BusinessPartner.Created @(topic: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1') {
    BusinessPartner : String;
  }
  event BusinessPartner.Changed @(topic: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1') {
    BusinessPartner : String;
  }
}
