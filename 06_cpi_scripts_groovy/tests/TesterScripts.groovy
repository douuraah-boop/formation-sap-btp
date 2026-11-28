import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonSlurper

// Mini banc d'essai : charge chaque script comme Cloud Integration, appelle processData et vérifie le résultat.
def racine = new File(getClass().protectionDomain.codeSource.location.toURI()).parentFile.parentFile
def shell = new GroovyShell(this.class.classLoader)
def charger = { String nom -> shell.parse(new File(racine, "scripts/${nom}.groovy")) }
def nouveauMessage = { String corps -> def m = new Message(); m.setBody(corps); m }

int reussis = 0
List<String> echecs = []
def test = { String nom, Closure verification ->
    try { verification(); reussis++; println "  OK    ${nom}" }
    catch (Throwable e) { echecs << nom; println "  ÉCHEC ${nom} : ${e.message?.readLines()?.first()}" }
}
def doitEchouer = { Closure appel, String motif ->
    try { appel() } catch (IllegalStateException e) { assert e.message.contains(motif); return }
    assert false : "une IllegalStateException contenant '${motif}' était attendue"
}

println 'preparer_lecture_business_partner'
def lecture = charger('preparer_lecture_business_partner')

test('prépare la relecture du Business Partner modifié') {
    def m = lecture.processData(nouveauMessage('{"type":"sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1","data":{"BusinessPartner":"1000101"}}'))
    assert m.getProperty('BusinessPartner') == '1000101'
    assert m.getHeaders()['SAP_ApplicationID'] == '1000101'
    assert m.getProperty('ignorer') == 'false'
}
test('marque à ignorer un autre type d\'événement') {
    def m = lecture.processData(nouveauMessage('{"type":"sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1","data":{"BusinessPartner":"1000102"}}'))
    assert m.getProperty('ignorer') == 'true'
    assert m.getProperty('BusinessPartner') == null
}
test('refuse un événement de changement sans numéro') {
    doitEchouer({ lecture.processData(nouveauMessage('{"type":"sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1","data":{}}')) }, 'sans numéro')
}
test('refuse un corps qui n\'est pas du JSON') {
    doitEchouer({ lecture.processData(nouveauMessage('<pas du json/>')) }, 'illisible')
}

println 'commande_s4_vers_salesforce'
def conversion = charger('commande_s4_vers_salesforce')
def commandeXml = { String statut, String lignes -> """<A_SalesOrder>
  <SalesOrder>5000001</SalesOrder><SoldToParty>1000101</SoldToParty><OverallSDProcessStatus>${statut}</OverallSDProcessStatus>
  <to_Item>${lignes}</to_Item>
</A_SalesOrder>""" }
def ligne = { String article, String quantite, String montant -> "<A_SalesOrderItem><Material>${article}</Material><RequestedQuantity>${quantite}</RequestedQuantity><NetAmount>${montant}</NetAmount></A_SalesOrderItem>" }

test('convertit une commande S/4HANA en commande Salesforce') {
    def m = conversion.processData(nouveauMessage(commandeXml('A', ligne('FOUR-PRO-200', '1', '1000.00') + ligne('MAINTENANCE-1AN', '1', '250.00'))))
    def json = new JsonSlurper().parseText(m.getBody(String))
    assert json.OrderNumber__c == '5000001'
    assert json.AccountExternalId__c == '1000101'
    assert json.Status == 'Draft'
    assert json.TotalAmount__c == 1250.00
    assert json.Items.size() == 2 && json.Items[0].productCode == 'FOUR-PRO-200'
    assert m.getHeaders()['Content-Type'] == 'application/json'
    assert m.getProperty('nombreDeLignes') == 2
}
test('calcule le total au centime près (0,10 + 0,20 = 0,30)') {
    def m = conversion.processData(nouveauMessage(commandeXml('C', ligne('A', '1', '0.10') + ligne('B', '1', '0.20'))))
    def texte = m.getBody(String)
    assert texte.contains('"TotalAmount__c":0.30') : texte
    assert new JsonSlurper().parseText(texte).Status == 'Activated'
}
test('accepte une commande sans ligne, avec un total à zéro') {
    def json = new JsonSlurper().parseText(conversion.processData(nouveauMessage(commandeXml('B', ''))).getBody(String))
    assert json.Items == [] && json.TotalAmount__c == 0
}
test('refuse un statut S/4HANA inconnu') {
    doitEchouer({ conversion.processData(nouveauMessage(commandeXml('Z', ligne('A', '1', '1')))) }, 'Statut S/4HANA inconnu')
}
test('refuse une commande sans client') {
    doitEchouer({ conversion.processData(nouveauMessage('<A_SalesOrder><SalesOrder>5000009</SalesOrder><OverallSDProcessStatus>A</OverallSDProcessStatus></A_SalesOrder>')) }, 'incomplète')
}

println "\n${reussis} réussis, ${echecs.size()} en échec"
if (echecs) System.exit(1)
