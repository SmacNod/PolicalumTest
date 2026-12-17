$path = 'src/styles/components.css'
$css = [IO.File]::ReadAllText($path).Replace("`r`n", "`n")
function Replace-Once([string]$source, [string]$old, [string]$new, [string]$label) {
  $old = $old.Replace("`r`n", "`n")
  $new = $new.Replace("`r`n", "`n")
  $count = [regex]::Matches($source, [regex]::Escape($old)).Count
  if ($count -ne 1) { throw "No se pudo aplicar '$label': coincidencias=$count" }
  return $source.Replace($old, $new)
}
$css = Replace-Once $css @'
.table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
}
'@ @'
.table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  table-layout: auto;
}
'@ 'table-layout base'
$css = Replace-Once $css @'
.table th,
.table td {
  padding: 10px;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
  white-space: nowrap;
}
'@ @'
.table th,
.table td {
  padding: 10px;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
  white-space: normal;
  overflow-wrap: break-word;
}
'@ 'celdas flexibles'
$css = Replace-Once $css @'
.col-actions {
  width: 1%;
  text-align: right;
}
'@ @'
.col-actions {
  width: 1%;
  text-align: right;
  white-space: nowrap;
}

.table-actions {
  display: inline-flex;
  width: max-content;
  max-width: 100%;
  min-width: max-content;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.table-actions > * {
  flex: 0 0 auto;
  margin: 0 !important;
}
'@ 'fila comun de acciones'
$css = Replace-Once $css @'
.desktop-table .table {
  width: 100%;
  min-width: 0 !important;
  table-layout: fixed;
'@ @'
.desktop-table .table {
  width: 100%;
  min-width: 0 !important;
  table-layout: auto;
'@ 'distribucion automatica en data-table'
$pattern = '(?s)/\* .{12} de las 8 columnas \*/\s*.*?(?=\.desktop-table th \{)'
if ([regex]::Matches($css, $pattern).Count -ne 1) { throw 'Bloque de distribución fija inesperado' }
$css = [regex]::Replace($css, $pattern, '', 1)
$css = Replace-Once $css "  letter-spacing: .035em;`n  white-space: normal;`n  overflow-wrap: anywhere;`n  border-bottom: 1px solid var(--dt-border);" "  letter-spacing: .035em;`n  white-space: normal;`n  overflow-wrap: break-word;`n  border-bottom: 1px solid var(--dt-border);" 'wrap de encabezados'
$css = Replace-Once $css @'
.desktop-table .col-actions {
  text-align: center;
  white-space: normal;
  overflow: hidden;
}
'@ @'
.desktop-table .col-actions {
  width: 1%;
  text-align: right;
  white-space: nowrap;
  overflow: visible;
}
'@ 'columna de acciones'
$css = Replace-Once $css @'
.desktop-table .col-actions > * {
  max-width: 100%;
}
'@ @'
.desktop-table .col-actions > .table-actions {
  max-width: none;
}
'@ 'contenedor de acciones'
$css = Replace-Once $css @'
.desktop-table .col-actions button,
.desktop-table .col-actions .btn {
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  min-height: 34px;
  margin: 3px 2px;
  padding: 7px 9px;
  justify-content: center;
  align-items: center;
  white-space: normal;
  overflow-wrap: anywhere;
  font-size: 11px;
  line-height: 1.25;
}
'@ @'
.desktop-table .col-actions button,
.desktop-table .col-actions .btn {
  display: inline-flex;
  width: auto;
  max-width: none;
  min-width: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  justify-content: center;
  align-items: center;
  flex: 0 0 auto;
  white-space: nowrap;
  overflow-wrap: normal;
  line-height: 1;
}
'@ 'botones compactos'
$css = Replace-Once $css @'
  .desktop-table .table {
    table-layout: fixed;
  }

'@ '' 'table-layout responsive'
$widthPattern = '(?m)^  \.desktop-table th:nth-child\(\d+\),\n  \.desktop-table td:nth-child\(\d+\) \{\n    width: [^;]+;\n  \}'
$widthCount = [regex]::Matches($css, $widthPattern).Count
if ($widthCount -ne 8) { throw "Se esperaban 8 reglas responsive por índice, encontradas: $widthCount" }
$css = [regex]::Replace($css, $widthPattern, '')
$css = Replace-Once $css @'
  .desktop-table .col-actions button,
  .desktop-table .col-actions .btn {
    width: 100%;
    margin: 2px 0;
    padding: 6px 4px;
    font-size: 10px;
  }
'@ '' 'apilamiento tablets'
$css = Replace-Once $css @'
  .desktop-table .col-actions button,
  .desktop-table .col-actions .btn {
    width: 100%;
    margin: 3px 0;
  }
'@ @'
  .desktop-table .col-actions button,
  .desktop-table .col-actions .btn {
    width: auto;
    margin: 0;
  }
'@ 'apilamiento laptops'
$css = Replace-Once $css @'
  .mobile-record-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 15px;
    padding-top: 13px;
    border-top: 1px solid var(--dt-border);
  }
'@ @'
  .mobile-record-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    margin-top: 15px;
    padding-top: 13px;
    border-top: 1px solid var(--dt-border);
  }

  .mobile-record-actions .table-actions {
    width: 100%;
    max-width: 100%;
    justify-content: flex-start;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
'@ 'acciones móviles en una fila'
$css = Replace-Once $css @'
  .mobile-record-actions button,
  .mobile-record-actions .btn {
'@ @'
  .mobile-record-actions > button,
  .mobile-record-actions > .btn {
'@ 'estilos móviles solo para botones directos'
$css = $css.Replace("`n", "`r`n")
[IO.File]::WriteAllText($path, $css, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Estilos actualizados; eliminadas 8 reglas responsive por índice (comprobado)."
