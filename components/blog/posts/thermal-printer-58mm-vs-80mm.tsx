import {
  Article,
  Lede,
  P,
  Strong,
  H2,
  Bullets,
  Numbered,
  Callout,
  PullQuote,
  Rule,
} from "@/components/blog/article-kit";

export default function ThermalPrinter58mmVs80mm() {
  return (
    <Article>
      <Lede>
        Printer lene se pehle 90% log sirf ek cheez poochte hain —
        <Strong> printer kitne ka hai?</Strong> Galat sawaal. Sahi sawaal hai:
        58mm ya 80mm, aur billing wala alag chahiye ya KOT wala. Yahi decide
        ho jaaye to baaki sab detail hai.
      </Lede>

      <H2>Thermal printer kya hota hai (aur kyu cheap padta hai)</H2>
      <P>
        Thermal printer me ink ya cartridge nahi hota — heat se print hota
        hai special coated paper par. Matlab ongoing kharcha sirf ek: paper
        roll. Na ribbon badalna, na cartridge dhoondhna, na print fade hone
        ka tension jab tak roll sahi grade ka ho. Isi wajah se har chhoti
        dukaan se lekar bada restaurant tak, billing aur KOT dono ke liye
        yehi standard hai — fast, saaf, aur maintenance almost zero.
      </P>

      <H2>58mm vs 80mm — asli farak</H2>
      <P>
        Dono thermal hi hain, farak sirf <Strong>width</Strong> ka hai — aur
        width decide karti hai ek line me kitni detail fit hogi.
      </P>
      <Bullets
        items={[
          <>
            <Strong>80mm</Strong> — pura roll ka bill: item name, qty, rate,
            amount ek hi line me comfortably aa jaate hain. Lambe item names,
            multiple taxes (CGST/SGST), discount lines — sab clean dikhta
            hai. Bills ke liye yehi zyada practical hai.
          </>,
          <>
            <Strong>58mm</Strong> — compact aur sasta, lekin lambi item names
            wrap ho jaati hain agli line me — bill thoda lamba ho jaata hai.
            Chhoti counter space, kiosk setup, ya sirf short KOT tickets ke
            liye theek hai.
          </>,
        ]}
      />
      <P>
        Seedha usage se socho: agar bill customer ko dena hai (readable,
        professional dikhna chahiye) — 80mm. Agar sirf kitchen ke liye chhota
        ticket chahiye jisme item + qty bas — 58mm bhi chal jaata hai, par
        80mm wahan bhi galat nahi.
      </P>

      <Rule />

      <H2>KOT ke liye alag printer kyu sahi rehta hai</H2>
      <P>
        Ek hi printer se bill aur KOT dono nikalna shuru me theek lagta hai —
        lekin rush hour me dikkat wahi shuru hoti hai. Counter par bill print
        ho raha hai, tabhi kitchen se naya order aaya — dono queue me lag
        jaate hain, staff confuse hota hai kaunsa slip kis table ka hai.
      </P>
      <PullQuote>
        Do saste printer, ek mehenga printer se better kaam karte hain.
      </PullQuote>
      <P>
        Alag printer — ek counter par bill ke liye, ek kitchen me KOT ke liye
        — se dono kaam parallel chalte hain, koi queue nahi banti. Aur agar
        ek printer kabhi kharab ho, poora billing nahi rukta, sirf ek side
        affect hoti hai. Do basic 58mm ya 80mm printers milakar aksar utne
        hi ya usse kam padte hain jitna ek high-end combo printer.
      </P>
      <Numbered
        items={[
          <>Counter printer — bill ke liye, jahan customer ko dena hai.</>,
          <>Kitchen printer — sirf KOT ke liye, kitchen me hi rakha hua.</>,
          <>
            Bar ya alag section hai to teesra bhi add kar sakte ho — setup
            same rehta hai.
          </>,
        ]}
      />

      <H2>Kya matter nahi karta</H2>
      <P>
        Yahaan log zyada confuse hote hain jitna zaroorat hai. Ye cheezein
        aam taur pe farak nahi daaltin:
      </P>
      <Bullets
        items={[
          <>
            <Strong>Brand hype</Strong> — jab tak printer standard ESC/POS
            command set support karta hai (almost sab karte hain), koi bhi
            reputed brand kaam kar dega.
          </>,
          <>
            <Strong>USB vs LAN</Strong> — dono chalte hain. USB seedha ek
            system se juda rehta hai, LAN network par multiple devices se
            print bhej sakte hain. Apni setup ke hisaab se choose karo,
            koi ek option doosre se hamesha behtar nahi hota.
          </>,
          <>
            <Strong>Fancy features</Strong> — auto-cutter, buzzer, extra
            ports — nice-to-have hain, must-have nahi. Basic print speed
            aur reliability hi asli cheez hai.
          </>,
        ]}
      />

      <H2>Paper roll — chhoti cheez, bada farak</H2>
      <P>
        Roll khud hi ongoing kharcha hai, isliye grade thoda dekh lena.
        Aam taur pe <Strong>55gsm</Strong> thickness decent quality maani
        jaati hai — patla roll cheap padta hai lekin print halka aata hai
        aur jaldi fade hota hai, khaaskar agar bill customer ko lambe time
        tak rakhna ho (warranty, order proof, waghera). Roll size printer
        ke width se match karna zaroori hai — 58mm printer me 80mm roll
        (ya ulta) fit hi nahi hoga.
      </P>

      <Callout label="Kharidne se pehle">
        Naya POS le rahe ho to pehle POS wale se poochho — aapka existing
        printer chalega ya nahi. Aam taur pe standard ESC/POS thermal
        printers sab jagah chal jaate hain, isliye purana printer phekne ki
        zaroorat kam hi padti hai. Hamare setup call me bhi yehi sabse pehla
        sawaal hota hai.
      </Callout>

      <P>
        Seedha socho: bill ke liye 80mm, KOT ke liye alag saste 58mm ya 80mm
        printer, aur roll grade thoda dhyaan se lo. Baaki sab detail hai —
        confuse hone ki zaroorat nahi.
      </P>
    </Article>
  );
}
