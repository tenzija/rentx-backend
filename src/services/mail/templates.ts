export function verifyEmailTemplate(link: string) {
  return {
    subject: "Verify your email",
    html: `<p>Verify your email by clicking:</p><p><a href="${link}">${link}</a></p>`,
  };
}

export function resetPasswordTemplate(link: string) {
  return {
    subject: "Reset your password",
    html: `<p>Reset your password here:</p><p><a href="${link}">${link}</a></p>`,
  };
}

export function waitlistJoinedTemplate() {
  return {
    subject: "You are on the RealChainX waitlist",
    html: "<p>Thanks for joining the RealChainX waitlist.</p><p>We will contact you as soon as early access is available.</p>",
    text: "Thanks for joining the RealChainX waitlist. We will contact you as soon as early access is available.",
  };
}

export function realChainXEcdPartnershipTemplate() {
  return {
    subject: "Poziv za ucesce u beta testiranju nove platforme za nekretnine i kripto transakcije",
    html: `<!DOCTYPE html>
<html lang="sr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Poziv za ucesce u beta testiranju nove platforme za nekretnine i kripto transakcije</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Oxanium:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    body, table, td, p, a {
      margin: 0;
      padding: 0;
      font-family: Inter, Segoe UI, Roboto, Arial, sans-serif;
    }

    img {
      border: 0;
      display: block;
      line-height: 100%;
      outline: none;
      text-decoration: none;
      max-width: 100%;
      height: auto;
    }

    .bg {
      background-color: #0a0a0b;
      background-image:
        radial-gradient(circle at 8% 12%, rgba(242, 201, 76, 0.16) 0, rgba(242, 201, 76, 0) 42%),
        radial-gradient(circle at 92% 88%, rgba(200, 155, 44, 0.18) 0, rgba(200, 155, 44, 0) 38%);
    }

    .shell {
      width: 100%;
      max-width: 680px;
      background: #141418;
      border: 1px solid #27272a;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45);
    }

    .hero {
      background: linear-gradient(135deg, #101115 0%, #151821 54%, #191a1f 100%);
      border-bottom: 1px solid #27272a;
    }

    .hero-grid {
      width: 100%;
    }

    .hero-col-left {
      width: 100%;
      vertical-align: middle;
      padding: 30px;
    }

    .hero-copy {
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(242, 201, 76, 0.24);
      border-radius: 20px;
      padding: 24px;
      background: linear-gradient(145deg, rgba(24, 24, 30, 0.95), rgba(15, 15, 18, 0.95));
    }

    .hero-bg-art {
      position: absolute;
      top: -46px;
      right: -82px;
      width: 360px;
      max-width: none;
      opacity: 0.18;
      filter: blur(5px);
      transform: rotate(-8deg);
      pointer-events: none;
    }

    .hero-copy-content {
      position: relative;
      z-index: 2;
      max-width: 74%;
    }

    .hero-logo-fallback {
      display: none;
      position: relative;
      z-index: 2;
      margin-bottom: 10px;
    }

    .hero-logo-title {
      color: #f2c94c;
      font-size: 20px;
      line-height: 1.05;
      font-weight: 800;
      letter-spacing: 0.18em;
      text-transform: uppercase;
    }

    .hero-logo-subtitle {
      margin-top: 4px;
      color: #f3f4f6;
      font-size: 11px;
      line-height: 1.2;
      font-weight: 600;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      opacity: 0.82;
    }

    .eyebrow {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #f2c94c;
      border: 1px solid rgba(242, 201, 76, 0.45);
      border-radius: 999px;
      padding: 6px 10px;
      font-weight: 700;
    }

    .title {
      margin-top: 16px;
      color: #f3f4f6;
      font-size: 30px;
      line-height: 1.14;
      font-family: Oxanium, Inter, Segoe UI, Roboto, Arial, sans-serif;
      font-weight: 700;
      letter-spacing: 0.01em;
    }

    .subtitle {
      margin-top: 12px;
      color: #a1a1aa;
      font-size: 14px;
      line-height: 1.6;
    }

    .content {
      padding: 30px;
      color: #f3f4f6;
    }

    .content p {
      color: #d4d4d8;
      font-size: 16px;
      line-height: 1.7;
      margin-bottom: 14px;
    }

    .lead {
      color: #f3f4f6;
      font-size: 17px;
      font-weight: 600;
    }

    .footer {
      border-top: 1px solid #27272a;
      padding: 18px 30px 24px 30px;
      color: #71717a;
      font-size: 12px;
      line-height: 1.6;
    }

    .footer a {
      color: #f2c94c;
      text-decoration: none;
      font-weight: 600;
    }

    .sig {
      margin-top: 18px;
      color: #f3f4f6;
      font-weight: 600;
    }

    @media screen and (max-width: 640px) {
      .shell {
        border-radius: 0;
      }

      .hero {
        background-image: none !important;
        background-color: #1b1f29 !important;
      }

      .hero-col-left,
      .content,
      .footer {
        display: block;
        width: 100% !important;
        padding: 22px !important;
        box-sizing: border-box;
      }

      .hero-copy {
        padding: 20px;
        border-color: rgba(242, 201, 76, 0.55) !important;
        background-image: none !important;
        background-color: #202534 !important;
      }

      .hero-bg-art {
        width: 260px;
        top: -26px;
        right: -70px;
        opacity: 0.2;
      }

      .hero-logo-fallback {
        display: block;
      }

      .hero-bg-art {
        display: none !important;
      }

      .hero-copy-content {
        max-width: 100%;
        position: relative;
        z-index: 5;
        padding: 12px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.07) !important;
        border: 1px solid rgba(242, 201, 76, 0.3);
      }

      .eyebrow {
        color: #ffe8a6 !important;
        -webkit-text-fill-color: #ffe8a6 !important;
        border-color: rgba(242, 201, 76, 0.72);
        background: rgba(242, 201, 76, 0.12);
      }

      .title {
        font-size: 24px;
        color: #ffffff !important;
        -webkit-text-fill-color: #ffffff !important;
        text-shadow: none !important;
      }

      .subtitle {
        color: #f8fafc !important;
        -webkit-text-fill-color: #f8fafc !important;
      }

      .hero-logo-title {
        color: #ffd76b !important;
        -webkit-text-fill-color: #ffd76b !important;
      }

      .hero-logo-subtitle {
        color: #f8fafc !important;
        -webkit-text-fill-color: #f8fafc !important;
        opacity: 1 !important;
      }

      .content p {
        font-size: 15px;
      }
    }
  </style>
</head>
<body class="bg" style="background-color:#0a0a0b; margin:0; padding:28px 14px;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="bg" style="background-color:#0a0a0b;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" cellspacing="0" cellpadding="0" class="shell">
          <tr>
            <td class="hero">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" class="hero-grid">
                <tr>
                  <td class="hero-col-left">
                    <div class="hero-copy">
                      <div class="hero-logo-fallback" aria-hidden="true">
                        <div class="hero-logo-title">RealChainX</div>
                        <div class="hero-logo-subtitle">NFT Ledger</div>
                      </div>
                      <div class="hero-copy-content">
                        <span class="eyebrow" style="color:#ffe8a6;">RealChainX</span>
                        <h1 class="title" style="color:#ffffff;">Poziv za ucesce u beta testiranju nove platforme za nekretnine i kripto transakcije.</h1>
                        <p class="subtitle" style="color:#f8fafc;"></p>
                      </div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="content">
              <p class="lead">Postovani,</p>

              <p>Zelim da vam predstavim novu aplikaciju koja povezuje trziste nekretnina i kripto valute, sa ciljem da unapredi nacin kupovine, prodaje i promocije nekretnina u savremenom digitalnom okruzenju.</p>

              <p>Nasa platforma je osmisljena da klijentima omoguci jednostavniji, brzi i moderniji pristup realizaciji transakcija, uz koriscenje tehnoloskih resenja koja postaju standard poslovanja u 21. veku. Pored same podrske pri transakcijama, aplikacija otvara i nove mogucnosti za prezentaciju i reklamiranje nekretnina, uz primenu savremenih marketinskih pristupa i digitalnih alata koji mogu znacajno povecati vidljivost ponude.</p>

              <p>Vazno je da naglasim da je trenutno u pitanju beta verzija platforme, sto znaci da je sistem u fazi testiranja i daljeg unapredjenja. U ovoj fazi trazimo 100 zainteresovanih klijenata koji bi zeleli da medju prvima isprobaju aplikaciju, testiraju njene funkcionalnosti i svojim sugestijama doprinesu razvoju jos kvalitetnijeg i efikasnijeg resenja.</p>

              <p>Verujemo da ovakav model poslovanja predstavlja pravac u kojem ce se trziste sve vise razvijati u narednom periodu. Zato smatramo da je sada pravi trenutak da se prepoznaju nove prilike, da se na vreme prilagodimo promenama i zauzmemo poziciju medju prvima koji ce imati prednost u koriscenju ovakvih inovacija.</p>

              <p>Ukoliko vas ova ideja zanima i zelite da saznate vise detalja, bice mi zadovoljstvo da odgovorim na sva vasa pitanja. Slobodno mi pisite u terminu koji vam odgovara, a mozemo se dogovoriti i za kratak telefonski razgovor.</p>

              <p class="sig">Srdacan pozdrav,<br />RealChainX tim.</p>
            </td>
          </tr>

          <tr>
            <td class="footer">
              RealChainX | Crypto Real Estate Platform<br />
              Kontakt: <a href="mailto:partnerships@realchainx.net">partnerships@realchainx.net</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`,
    text: `Postovani,

Zelim da vam predstavim novu aplikaciju koja povezuje trziste nekretnina i kripto valute, sa ciljem da unapredi nacin kupovine, prodaje i promocije nekretnina u savremenom digitalnom okruzenju.

Nasa platforma je osmisljena da klijentima omoguci jednostavniji, brzi i moderniji pristup realizaciji transakcija, uz koriscenje tehnoloskih resenja koja postaju standard poslovanja u 21. veku. Pored same podrske pri transakcijama, aplikacija otvara i nove mogucnosti za prezentaciju i reklamiranje nekretnina, uz primenu savremenih marketinskih pristupa i digitalnih alata koji mogu znacajno povecati vidljivost ponude.

Vazno je da naglasim da je trenutno u pitanju beta verzija platforme, sto znaci da je sistem u fazi testiranja i daljeg unapredjenja. U ovoj fazi trazimo 100 zainteresovanih klijenata koji bi zeleli da medju prvima isprobaju aplikaciju, testiraju njene funkcionalnosti i svojim sugestijama doprinesu razvoju jos kvalitetnijeg i efikasnijeg resenja.

Verujemo da ovakav model poslovanja predstavlja pravac u kojem ce se trziste sve vise razvijati u narednom periodu. Zato smatramo da je sada pravi trenutak da se prepoznaju nove prilike, da se na vreme prilagodimo promenama i zauzmemo poziciju medju prvima koji ce imati prednost u koriscenju ovakvih inovacija.

Ukoliko vas ova ideja zanima i zelite da saznate vise detalja, bice mi zadovoljstvo da odgovorim na sva vasa pitanja. Slobodno mi pisite u terminu koji vam odgovara, a mozemo se dogovoriti i za kratak telefonski razgovor.

Srdacan pozdrav,
RealChainX tim.`,
  };
}
