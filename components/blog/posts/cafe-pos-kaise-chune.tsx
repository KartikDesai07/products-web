import { SITE } from "@/lib/site";
import {
  Article,
  Lede,
  P,
  Strong,
  H2,
  Numbered,
  Callout,
  PullQuote,
} from "@/components/blog/article-kit";

export default function CafePosKaiseChune() {
  return (
    <Article>
      <Lede>
        Har POS ka demo achha lagta hai — smooth screen, tez billing, saaf
        dikhne wale reports. Dikkat tab shuru hoti hai jab aap live ho jaate
        ho aur wo cheezein saamne aati hain jo demo me kisi ne dikhayi hi
        nahi. Ye 7 sawaal demo ke andar hi pooch lo, taaki baad me pachtaana
        na pade.
      </Lede>

      <H2>Demo dekhna easy hai, sahi POS chunna nahi</H2>
      <P>
        Zyaadatar demo ek hi tarah se chalti hai — salesperson apna phone ya
        laptop kholta hai, dummy menu pe do-teen order maar ke dikhata hai,
        sab kuch chamakta hai. Lekin ye aapke cafe ki asli life nahi hai.
        Asli test tab hota hai jab peak hour me net dheela ho, koi naya
        counter staff order le raha ho, ya printer atak jaaye. Nichhe di gayi
        7 cheezein aapko wahi asli tasveer dikhati hain — bas demo ke andar
        hi thoda push karna padega.
      </P>

      <H2>7 cheezein jo demo me hi check kar lo</H2>
      <Numbered
        items={[
          <>
            <Strong>Subscription ya one-time —</Strong> monthly rent kam
            dikhne se sasta nahi ho jaata. 3 saal ka poora hisaab lagao —
            setup fee, monthly/yearly charge, upgrade cost — sab jodkar.
            Kabhi-kabhi one-time wala option 3 saal me subscription se saste
            padta hai, kabhi ulta.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — 3 saal ka total kitna aayega, abhi ka aur
              aage ka dono milaakar?
            </span>
          </>,
          <>
            <Strong>Offline chalega? —</Strong> cafe ka wifi kabhi na kabhi
            jaata hi hai. Billing us waqt ruk jaaye to line lag jaati hai
            aur customer gussa hota hai.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — router band karke dikhao, billing chalti
              rehti hai ya screen atak jaati hai?
            </span>
          </>,
          <>
            <Strong>Data kiska hai —</Strong> aapka sales data, customer
            list, menu — sab aapka business hai. Export mil sakta hai ya
            nahi, aur account kis naam pe register hai, ye clear hona
            chahiye.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — poora data ek click me export kar sakte
              hain kya, aur account kiske naam pe hoga?
            </span>
          </>,
          <>
            <Strong>Printer support —</Strong> naya printer khareedna
            padega ya jo 58mm/80mm thermal counter pe pehle se laga hai wo
            hi chal jaayega, ye paise ka farak bana sakta hai.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — apna hi printer laake connect karke
              dikhao.
            </span>
          </>,
          <>
            <Strong>GST sahi karta hai —</Strong> inclusive aur exclusive
            dono tarah ke pricing chalane chahiye, aur bill pe FSSAI number
            sahi jagah aana chahiye. Ye chhoti si cheez hai lekin galat hui
            to inspection me dikkat hoti hai.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — ek item inclusive aur ek exclusive rakhkar
              bill nikaal ke dikhao.
            </span>
          </>,
          <>
            <Strong>Staff seekh payega —</Strong> aap khud tech-savvy ho to
            koi baat nahi, lekin roz billing wahi staff karega jo shaayad
            naya-naya hai. System jitna simple, training utni kam.
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — apne sabse naye staff member se ek order
              khud chalwao, bina help ke.
            </span>
          </>,
          <>
            <Strong>Support kaisa hai —</Strong> go-live ke pehle din
            printer atak jaaye ya login na ho, tab phone kaun uthaayega aur
            kitni der me?
            <br />
            <span className="text-cream/70">
              Demo me ye poocho — go-live ke baad support kis number pe
              milega, aur response time kya hai?
            </span>
          </>,
        ]}
      />

      <Callout label="TIP">
        Demo hamesha <Strong>apne asli menu</Strong> ke saath maango, dummy
        data ke saath nahi. Dummy menu me sab tez aur saaf lagta hai — asli
        test tab hota hai jab aapke 60-70 items, combos, aur modifiers usme
        daale jaate hain.
      </Callout>

      <H2>In sawaalon ka jawab mile to hi haan bolo</H2>
      <P>
        Koi bhi POS perfect nahi hota — har ek me kuch trade-off hoga. Baat
        ye nahi ki sab kuch ekdum sahi ho, baat ye hai ki jo bhi limitation
        hai wo aapko demo me hi pata chal jaaye, bill aane ke baad nahi. Aam
        taur pe jo cafe sabse zyaada pareshaan hote hain, unki wajah yahi
        hoti hai — koi cheez demo me poochi hi nahi gayi thi.
      </P>
      <PullQuote>
        Jo sawaal demo me nahi poocha, wo bill pe surprise banke aata hai.
      </PullQuote>

      <P>
        Hum {SITE.brand} mein bhi yahi 7 sawaal khud se poochte hain, kyunki jawab
        agar seedha aur asaani se demo me diya ja sake, to system bhi
        waisa hi seedha hoga. Agla demo lete waqt, ye list saath rakhkar
        jaao — 20 minute me jo saaf ho jaayega, wo mahino ki takleef bacha
        dega.
      </P>
    </Article>
  );
}
