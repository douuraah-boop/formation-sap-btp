# Lance les tests des scripts Groovy avec le Groovy rangé dans ..\_outils (non versionné).
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$racine = $PSScriptRoot
$groovy = Join-Path $racine '..\_outils\groovy-4.0.24'
$cp = @("$groovy\groovy-4.0.24.jar", "$groovy\groovy-json-4.0.24.jar", "$groovy\groovy-xml-4.0.24.jar", "$racine\stubs") -join ';'
& java "-Dfile.encoding=UTF-8" "-Dstdout.encoding=UTF-8" "-Dgroovy.source.encoding=UTF-8" -cp $cp groovy.ui.GroovyMain "$racine\tests\TesterScripts.groovy"
exit $LASTEXITCODE
