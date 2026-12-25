# 🎄 Amigo Secreto da Família

Aplicação web moderna e responsiva para organizar o **Amigo Secreto da família**, hospedada gratuitamente no **GitHub Pages** com backend seguro no **Firebase** (Authentication com Google, Firestore, Cloud Functions e envio automático de e-mails).

## ✨ Funcionalidades

- **Login com conta Google** (Firebase Authentication).
- **Sigilo Total no Sorteio (inclusive para o organizador!)**:
  - Ninguém tira a si mesmo (`A ≠ B`).
  - Sem ciclos de 2 (`A` tira `B` e `B` tira `A` é bloqueado automaticamente).
  - Suporte a **restrições extras** (ex.: impedir que casais se tirem).
  - O sorteio executa no servidor (Firebase Cloud Functions) e salva cada resultado em uma caixa privada protegida por `firestore.rules`, onde **apenas o próprio participante** consegue ler quem tirou.
- **Envio automático por e-mail** (compatível com a extensão oficial **Trigger Email from Firestore**) + botão para o organizador **reenviar e-mail** individualmente sem ver quem a pessoa tirou.
- **Envelope Interativo de Revelação** com confetes e opção de ocultar o nome na tela.
- **Lista de Presentes Ilimitada**: cada pessoa adiciona quantos itens quiser (nome do presente, link do produto, preço estimado, observações e prioridade) — visível para toda a família.
- **Perfil com Tamanhos e Dicas**: camisa, calça, calçado, coisas que gosta e coisas que prefere evitar.
- **Mural da Família**: chat aberto com reações em emoji.
- **Recados Secretos em dois canais**:
  - **Para quem me tirou**: você aparece identificado, mas não sabe quem é o destinatário.
  - **Para quem eu tirei**: você sabe para quem está mandando, mas aparece como **"Seu Amigo Secreto"** (anônimo).
- **Modo Demonstração Local**: teste tudo imediatamente no navegador antes mesmo de configurar o Firebase, alternando entre os membros fictícios da família!

---

## 🚀 Rodando localmente

```bash
npm install
npm run dev
```

Sem um arquivo `.env`, o site abre com o botão **Explorar Modo Demonstração** habilitado para você testar todas as telas, fazer sorteios simulados e trocar de usuário para ver os recados anônimos funcionando.

---

## 🔥 Configurando o Firebase (Produção com Sigilo Total + E-mails)

### 1. Crie o projeto no Firebase
1. Acesse o [Firebase Console](https://console.firebase.google.com/) e crie um projeto.
2. Ative o plano **Blaze** (necessário para Cloud Functions e envio de e-mails; o uso de uma família fica praticamente dentro da cota gratuita).

### 2. Ative Login com Google e Firestore
1. Em **Authentication → Sign-in method**, ative o provedor **Google**.
2. Em **Authentication → Settings → Authorized domains**, adicione o domínio do seu GitHub Pages (ex: `seu-usuario.github.io`).
3. Em **Firestore Database**, crie o banco em modo de produção (região `southamerica-east1`).

### 3. Instale a extensão oficial de E-mail
1. No Firebase Console, vá em **Extensions → Explore Extensions**.
2. Instale **Trigger Email from Firestore** (`firestore-send-email`).
3. Configure a coleção como `mail` (padrão) e informe seu SMTP (por exemplo, Gmail com Senha de App ou Brevo/Resend SMTP).

### 4. Faça deploy das Rules e Cloud Functions
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # selecione seu projeto Firebase

cd functions
npm install
npm run build
cd ..

firebase deploy --only firestore:rules,functions
```

### 5. Configure as credenciais no `.env` (local) e no GitHub (produção)
Copie `.env.example` para `.env` e preencha os valores do seu Web App do Firebase:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_INITIAL_ADMIN_EMAIL=seu-email@gmail.com
```

---

## 🌐 Publicando no GitHub Pages

1. Suba este repositório para o GitHub na branch `main`.
2. No repositório do GitHub, vá em **Settings → Secrets and variables → Actions** e adicione os 7 secrets `VITE_FIREBASE_*` e `VITE_INITIAL_ADMIN_EMAIL`.
3. Em **Settings → Pages**, escolha **Source: GitHub Actions**.
4. A cada `git push` na `main`, o workflow `.github/workflows/deploy.yml` fará o build e publicará automaticamente!
