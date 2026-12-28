# AGENTS.md — Adaptação: LS - Luna Store -> Edclaudia Ribeiro (Perfumaria)

## REGRA DE OURO (CRÍTICO)
Este repositório é um clone funcional da loja **LS - Luna Store**.
- **NÃO** recrie o projeto do zero.
- **NÃO** altere a paleta de cores (`#FAF6F4`, `#F2E8E5`, `#9E4758`, `#3D1822`, `#C89B6E`, `#241B1E`, `#6E5D62`).
- **NÃO** altere as fontes (`Cormorant Garamond` e `Plus Jakarta Sans`), o layout editorial, os cards `3:4`, as animações ou a estrutura do `tailwind.config.js` e `index.css`.
- **APENAS** refatore o domínio de roupas femininas para **perfumaria e cosméticos multimarcas** (**Natura, O Boticário, Avon e Eudora**).

## 1. Identidade da Nova Marca
- **Nome:** Edclaudia Ribeiro
- **Monograma / Logo:** Trocar `LS` + `LUNA STORE` por **`ER`** + **`EDCLAUDIA RIBEIRO`** no `BrandLogo.tsx`, `index.html` e rodapé.
- **Admin padrão:** `admin@edclaudiaribeiro.com.br` / `123456`
- **Banco MySQL:** `edclaudia_ribeiro` (porta API: `3334`, frontend: `5174`).

## 2. Mapeamento de Domínio (O que trocar)
- **Produtos:** Vestidos/Alfaiataria -> Perfumes, Body Splashes, Hidratantes e Kits Presenteáveis.
- **Nova entidade `Brand`:** `Natura`, `O Boticário`, `Avon`, `Eudora` (com filtro no catálogo e badge no `ProductCard.tsx`).
- **Variações (`ProductVariant`):**
  - Remover `size` (`PP–GG`) e `colorHex`.
  - Usar `label` (ex.: `50ml`, `75ml`, `100ml`, `200ml`, `Refil`) e `priceOverride` opcional.
- **Detalhes do produto (`Product`):**
  - Adicionar `olfactoryFamily` (ex.: Floral, Amadeirado, Oriental, Frutal), `topNotes`, `heartNotes`, `baseNotes` e `intensity` (`Suave` | `Moderada` | `Marcante`).
  - Substituir o modal `SizeGuideModal.tsx` (Guia de Medidas) por **`OlfactoryPyramidModal.tsx`** (Pirâmide Olfativa visual: Topo, Coração e Fundo).
- **Seção `ShopTheLook.tsx` / `Lookbook`:**
  - Manter exatamente a mesma mecânica de hotspots (`posX`, `posY`), apenas renomeando textos para **"Monte seu Ritual / Kit"** (ex.: Perfume + Hidratante + Body Splash).

## 3. Regras Técnicas (Windows)
- Use sempre `npm.cmd` e `npx.cmd` no PowerShell.
- Após alterar `backend/prisma/schema.prisma`, execute `npx.cmd prisma validate`.
- No `seed.ts`, crie as 4 marcas (**Natura, O Boticário, Avon, Eudora**), 5 categorias (`Perfumaria Feminina`, `Perfumaria Masculina`, `Corpo & Banho`, `Maquiagem`, `Kits & Presentes`), 8 produtos realistas, 1 ritual com 3 hotspots e cupons (`BEMVINDA10`, `EDCLAUDIA15`).
- Ao finalizar, valide `npm.cmd run build` no `backend/` e no `frontend/`.