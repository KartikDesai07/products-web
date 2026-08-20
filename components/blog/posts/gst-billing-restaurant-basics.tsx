import { SITE } from "@/lib/site";
import {
  Article,
  Bullets,
  Callout,
  H2,
  Lede,
  Numbered,
  P,
  PullQuote,
  Rule,
  Strong,
} from "@/components/blog/article-kit";

export default function GstBillingRestaurantBasics() {
  return (
    <Article>
      <Lede>
        GST bill dekh ke customer confuse ho jaaye, ya counter pe khud aapko
        samajh na aaye ki tax kaise laga — dono situation avoidable hain.
        Yahan koi CA-level detail nahi, bas wo basics jo har cafe/restaurant
        counter pe roz kaam aate hain.
      </Lede>

      <H2>Inclusive vs exclusive — ek chai ke example se</H2>
      <P>
        Menu pe likha rate hi confusion ki jad hai. Do tareeke hote hain rate
        likhne ke:
      </P>
      <Bullets
        items={[
          <>
            <Strong>Inclusive:</Strong> Menu pe “Chai — ₹20” likha hai, to
            customer ₹20 hi dega. Tax us ₹20 ke <Strong>andar hi</Strong>{" "}
            chhupa hua hai — bill pe breakup dikhega, lekin final amount ₹20
            hi rahega.
          </>,
          <>
            <Strong>Exclusive:</Strong> Menu pe “Chai — ₹20 + taxes” likha
            hai, to bill banate waqt tax <Strong>upar se judega</Strong> — final
            amount ₹20 se zyada aayega.
          </>,
        ]}
      />
      <P>
        Dono legal hain — bas customer ko pata hona chahiye kaunsa tareeka
        follow ho raha hai, warna bill dekh ke bahas hoti hai. Zyada cafes
        inclusive rakhte hain kyunki menu ka number hi final lagta hai, aur
        customer ko surprise nahi milta.
      </P>

      <H2>Bill pe kya-kya hona chahiye</H2>
      <P>
        Har bill ek chhota legal document hai — sirf total dikhana kaafi nahi.
        Ye cheezein bill pe honi chahiye:
      </P>
      <Numbered
        items={[
          <>
            <Strong>GSTIN</Strong> — aapka registration number, print pe clear
            dikhna chahiye, chhupa hua ya chhota font nahi.
          </>,
          <>
            <Strong>FSSAI license number</Strong> — food business hai to ye
            bhi bill ya premises pe hona zaroori hai, GST se alag rule hai.
          </>,
          <>
            <Strong>Tax breakup</Strong> — CGST aur SGST alag-alag line me,
            sirf ek combined “GST” line kaafi nahi.
          </>,
          <>
            <Strong>Bill number series</Strong> — sequential aur continuous.
            Bill 101 ke baad 103 nahi aana chahiye, gap dikhega to audit me
            sawaal uthta hai.
          </>,
          <>Date, time, aur item-wise rate — jo already har POS bill me hota hai.</>,
        ]}
      />

      <H2>Composition vs regular scheme</H2>
      <P>
        Do broad schemes hote hain jinke under restaurant register ho sakta
        hai — <Strong>composition</Strong> aur <Strong>regular</Strong>. Dono
        ke billing rules, rate, aur input credit ka treatment alag hai. Kaunsa
        scheme aapke business ke liye sahi hai — ye purely aapke turnover aur
        setup pe depend karta hai, isliye ye decision khud ya online padh ke
        mat lo.
      </P>

      <H2>POS me GST mode pehle din hi kyu set karna chahiye</H2>
      <P>
        Ye wo cheez hai jo log aksar “baad me theek kar lenge” soch ke chhod
        dete hain — aur yahi sabse mehenga padta hai.
      </P>
      <Bullets
        items={[
          <>
            Purane bills ki history <Strong>badalti nahi</Strong> — agar
            pehle mahine inclusive mode pe bill kate, aur baad me exclusive pe
            switch kiya, to purane bills wahi rahenge jaise the. Reconciliation
            ke waqt do alag pattern milenge.
          </>,
          <>
            GSTIN aur FSSAI number ek baar set ho gaye to har print pe
            automatically aate hain — galat number kayi din tak jaata rahe to
            har bill dobara nahi chhap sakte.
          </>,
          <>
            Bill number series bhi ek continuity hai — beech me reset karna ya
            mode badalna audit trail me confusion daalta hai.
          </>,
        ]}
      />
      <PullQuote>
        GST setup ek baar sahi ho jaaye to rozana ka kaam invisible ho jaata
        hai — bill kategi, tax sahi lagega, aap billing pe focus karoge.
      </PullQuote>
      <P>
        Isliye jab bhi naya POS setup karo — chahe {SITE.brand} ho ya koi aur —
        pehle din hi GST mode, GSTIN, aur FSSAI number fix kar lo. Restaurant
        services pe aam taur pe 5% slab dekhi jaati hai, lekin ye category aur
        aapke business ke hisaab se alag ho sakta hai — confirm karna hi safe
        raasta hai.
      </P>

      <Callout label="DHYAN">
        Ye general information hai, tax rules badalte rehte hain — apne CA ya
        tax consultant se confirm karke hi decisions lo.
      </Callout>

      <Rule />

      <P>
        Seedhi baat: bill me galti chhoti lage, par uska asar audit se leke
        customer trust tak jaata hai. Ek baar setup sahi kar lo, phir roz ka
        hisaab khud sahi rahega.
      </P>
    </Article>
  );
}
