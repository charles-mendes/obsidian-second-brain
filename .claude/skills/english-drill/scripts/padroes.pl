#!/usr/bin/perl
# Atualiza "Padrões de Erro.md" a partir do "Caderno de Erros.md".
# Reescreve SÓ o que está entre as marcações <!-- resumo --> e <!-- erros:pN --> / <!-- erros:novo -->.
# As explicações de cada padrão ficam intactas.
#
# Uso:  perl padroes.pl ["<pasta 5 - Meus Erros>"]
# Saída: uma linha de resumo; "SEM SEÇÃO: pN" se um padrão do caderno ainda não tem seção no arquivo.
use strict;
use warnings;
use utf8;
use open qw(:std :encoding(UTF-8));
use FindBin;

# Padrão: <raiz do repo>/English/5 - Meus Erros (o script fica em <raiz>/.claude/skills/english-drill/scripts)
my $dir = $ARGV[0] // "$FindBin::Bin/../../../../English/5 - Meus Erros";
my $caderno = "$dir/Caderno de Erros.md";
my $padroes = "$dir/Padrões de Erro.md";

sub slurp { my ($f) = @_; open(my $h, '<', $f) or die "Não abriu $f: $!\n"; local $/; my $t = <$h>; close $h; return $t; }

# ---- 1. Ler os erros do caderno ----
my (%itens, %vezes, %abertos, %dominados);
my $secao = '';   # seção atual do Caderno; itens em "Em observação" contam em "vezes", nunca em "abertos"
for my $l (split /\r?\n/, slurp($caderno)) {
    if ($l =~ /^## (.+?)\s*$/) { $secao = $1; next; }
    next unless $l =~ /^- \[( |x)\] ((?:#\w+ )+)· (.+?) · \*\*(.+?)\*\* — (.*?) \((\d{4}-\d\d-\d\d)[^)]*\)( ×(\d+))?(.*)$/;
    my ($check, $tags, $kw, $topico, $corpo, $data, $n, $resto) = ($1, $2, $3, $4, $5, $6, $8 // 1, $9);
    my @tags = map { s/^#//r } split ' ', $tags;
    my $dom = $check eq 'x';
    my $obs = ($secao eq 'Em observação') ? 1 : 0;
    my ($caixa) = $resto =~ /caixa (\d)/;
    my ($quando) = $resto =~ /dominado (\d{4}-\d\d-\d\d)/;
    for my $t (@tags) {
        my @outros = map { s/^p/padrão /r } grep { $_ ne $t && $_ ne 'novo' } @tags;
        my $txt = "- " . ($dom ? "✅" : $obs ? "👀" : "🔄") . " $corpo · *$topico* · desde $data" . ($n > 1 ? " ×$n" : '');
        $txt .= $dom ? " · dominado " . ($quando // '') : $obs ? " · em observação" : (defined $caixa ? " · caixa $caixa" : ($resto =~ /· fila/ ? " · na fila" : ''));
        $txt .= " · também " . join(', ', @outros) if @outros;
        push @{ $itens{$t} }, { txt => $txt, dom => $dom, obs => $obs, n => $n };
        $vezes{$t} += $n;
        if ($dom) { $dominados{$t}++ } elsif (!$obs) { $abertos{$t}++ }
    }
}

# ---- 2. Reescrever os blocos ----
my $doc = slurp($padroes);
my $crlf = ($doc =~ /
/) ? 1 : 0;   # CRLF (Windows/Obsidian): normaliza e devolve igual
$doc =~ s/
/
/g;
my %nome;
while ($doc =~ /^## Padrão (\d+) — (.+?)\s*$/mg) { $nome{"p$1"} = "Padrão $1 — $2"; }

my %tem_bloco;
$doc =~ s{(<!-- erros:(\w+) -->)\n.*?(<!-- /erros:\2 -->)}{
    my ($ini, $t, $fim) = ($1, $2, $3);
    $tem_bloco{$t} = 1;
    my @l = sort { ($a->{dom} ? 2 : $a->{obs} ? 1 : 0) <=> ($b->{dom} ? 2 : $b->{obs} ? 1 : 0) || $b->{n} <=> $a->{n} } @{ $itens{$t} // [] };
    my $corpo = @l ? join("\n", map { $_->{txt} } @l) : '_Nenhum erro registrado._';
    "$ini\n$corpo\n$fim";
}gse;

my @ps = sort { ($abertos{$b} // 0) <=> ($abertos{$a} // 0) || ($vezes{$b} // 0) <=> ($vezes{$a} // 0) }
         grep { exists $nome{$_} } keys %nome;
my $tab = "| Padrão | Abertos | Dominados | Vezes |\n|---|---|---|---|\n";
for my $p (@ps) {
    my $ab = $abertos{$p} // 0;
    $tab .= sprintf "| [[#%s]] | %s | %d | %d |\n", $nome{$p}, ($ab ? $ab : '✅ 0'), $dominados{$p} // 0, $vezes{$p} // 0;
}
my $nv = $abertos{novo} // 0;
$tab .= "| [[#Candidatos a padrão (#novo)]] | $nv | " . ($dominados{novo} // 0) . " | " . ($vezes{novo} // 0) . " |";
$doc =~ s{(<!-- resumo -->)\n.*?(<!-- /resumo -->)}{$1\n$tab\n$2}s;

open(my $o, '>', $padroes) or die "Não gravou $padroes: $!\n";
$doc =~ s/
/
/g if $crlf;
print $o $doc;
close $o;

# ---- 3. Avisos ----
my $total = 0; $total += $_ for values %abertos;
print "Padrões de Erro.md atualizado: ", scalar(@ps), " padrões, $total itens abertos (contando cada tag).\n";
# #som (modo fala) e #escuta (modo escuta) não são padrões de gramática: não têm seção
for my $t (sort keys %itens) { print "SEM SEÇÃO: $t\n" unless $tem_bloco{$t} || $t eq 'som' || $t eq 'escuta' || $t =~ /^e[1-5]$/; }
