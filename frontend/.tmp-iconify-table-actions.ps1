$featureRoot = 'src/app/features'
$iconImport = "import { IconComponent } from '../../../shared/components/icon/icon.component';"
$actionPattern = [regex]'(?is)<button(?<attrs>[^>]*)>(?<body>.*?)</button>'
$files = Get-ChildItem -Path $featureRoot -Recurse -Filter *.html
$pagesChanged = 0
$actionsChanged = 0
$unmapped = [Collections.Generic.List[string]]::new()
foreach ($file in $files) {
  $html = [IO.File]::ReadAllText($file.FullName)
  if ($html -notmatch '#rowActions') { continue }
  $localChanges = 0
  $html = [regex]::Replace($html, '(?is)<ng-template\s+#rowActions\b[\s\S]*?</ng-template>', {
    param($templateMatch)
    $block = $templateMatch.Value
    $block = [regex]::Replace($block, '<div\s+class="(?:filter-actions|venta-acciones)"[^>]*>', '')
    $block = [regex]::Replace($block, '</div>(\s*</ng-template>)', '$1')
    $block = $actionPattern.Replace($block, {
      param($buttonMatch)
      $bodyText = [regex]::Replace($buttonMatch.Groups['body'].Value, '<[^>]+>', ' ')
      $bodyText = [regex]::Replace($bodyText, '\{\{[\s\S]*?\}\}', ' ')
      $label = [regex]::Replace($bodyText, '\s+', ' ').Trim()
      if (-not $label) { $label = 'Abrir acción' }
      $normalized = $label.Normalize([Text.NormalizationForm]::FormD)
      $normalized = [regex]::Replace($normalized, '\p{Mn}', '').ToLowerInvariant()
      $icon = 'settings'; $tone = 'info'
      if ($normalized -match 'editar') { $icon = 'edit'; $tone = 'primary' }
      elseif ($normalized -match 'eliminar|quitar') { $icon = 'trash'; $tone = 'danger' }
      elseif ($normalized -match 'rechazar|anular') { $icon = 'x'; $tone = 'danger' }
      elseif ($normalized -match 'no compro|cancelar') { $icon = 'x'; $tone = 'warning' }
      elseif ($normalized -match 'aprobar|aceptar|confirmar') { $icon = 'check'; $tone = 'success' }
      elseif ($normalized -match 'convertir') { $icon = 'cart'; $tone = 'success' }
      elseif ($normalized -match 'pagar') { $icon = 'cash'; $tone = 'success' }
      elseif ($normalized -match 'recibir') { $icon = 'box'; $tone = 'success' }
      elseif ($normalized -match 'cobertura') { $icon = 'shield'; $tone = 'info' }
      elseif ($normalized -match 'pdf') { $icon = 'file'; $tone = 'info' }
      elseif ($normalized -match 'excel') { $icon = 'grid'; $tone = 'success' }
      elseif ($normalized -match 'historial') { $icon = 'clock'; $tone = 'info' }
      elseif ($normalized -match 'foto|imagen') { $icon = 'image'; $tone = 'info' }
      elseif ($normalized -match 'asignar') { $icon = 'users'; $tone = 'primary' }
      elseif ($normalized -match 'conductor') { $icon = 'user'; $tone = 'info' }
      elseif ($normalized -match 'estado') { $icon = 'refresh'; $tone = 'info' }
      elseif ($normalized -match 'saldo') { $icon = 'wallet'; $tone = 'info' }
      elseif ($normalized -match 'ticket') { $icon = 'receipt'; $tone = 'info' }
      elseif ($normalized -match 'resumen') { $icon = 'file'; $tone = 'info' }
      elseif ($normalized -match 'ver|detalle') { $icon = 'eye'; $tone = 'info' }
      elseif ($normalized -match 'procesar') { $icon = 'settings'; $tone = 'primary' }
      else { $unmapped.Add("$($file.FullName): $label") }
      $attrs = $buttonMatch.Groups['attrs'].Value
      $attrs = [regex]::Replace($attrs, '\sclass="[^"]*"', '')
      $attrs = [regex]::Replace($attrs, '\s(?:title|aria-label)="[^"]*"', '')
      $attrs = $attrs.TrimEnd()
      return '<button' + $attrs + ' class="table-action-icon ' + $tone + '" title="' + $label + '" aria-label="' + $label + '"><app-icon name="' + $icon + '"></app-icon></button>'
    })
    return $block
  })
  $count = [regex]::Matches($html, '<button[^>]*class="table-action-icon ').Count
  if ($count -gt 0) {
    [IO.File]::WriteAllText($file.FullName, $html, (New-Object System.Text.UTF8Encoding($false)))
    $pagesChanged++
    $actionsChanged += $count
  }
  $tsPath = [IO.Path]::ChangeExtension($file.FullName, '.ts')
  if ((Test-Path $tsPath) -and $html -match '<app-icon') {
    $ts = [IO.File]::ReadAllText($tsPath)
    if ($ts -notmatch 'IconComponent') {
      if ($ts -notmatch 'DataTableComponent') { throw "No se encontró DataTableComponent para insertar IconComponent en $tsPath" }
      $ts = [regex]::Replace($ts, '(?m)^import \{ DataTableComponent \} from ', "$iconImport`nimport { DataTableComponent } from ", 1)
      $ts = [regex]::Replace($ts, '(imports:\s*\[\s*)(?!IconComponent)', '$1IconComponent,', 1)
      [IO.File]::WriteAllText($tsPath, $ts, (New-Object System.Text.UTF8Encoding($false)))
    }
  }
}
Write-Output "Plantillas modificadas: $pagesChanged; acciones iconificadas: $actionsChanged"
if ($unmapped.Count) { Write-Output 'Acciones con fallback de engranaje:'; $unmapped | ForEach-Object { Write-Output $_ } }
