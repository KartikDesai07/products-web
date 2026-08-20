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

export default function QrMenuOrderingGuide() {
  return (
    <Article>
      <Lede>
        Table pe chipka QR code dekhkar sabse pehla sawaal yahi aata hai —
        &ldquo;ye asli me kaam karta hai, ya sirf dikhawe ke liye hai?&rdquo;
        Seedha jawaab: agar sahi tareeke se laga ho, to haan, kaafi kaam
        aata hai. Lekin &ldquo;automatic&rdquo; wala QR ordering — jahan customer order
        daale aur seedha kitchen me chala jaaye, bina kisi ke dekhe — chhote
        cafe ke liye sahi setup nahi hai. Yahan poora flow samjhate hain.
      </Lede>

      <H2>Flow kya hota hai</H2>
      <P>
        Customer table pe baithta hai, QR scan karta hai, aur phone pe seedha
        menu khul jaata hai — koi app download nahi, koi login nahi. Wahan se
        order counter tak pahunchne ka raasta kuch aisa hota hai:
      </P>
      <Numbered
        items={[
          "Customer QR scan karta hai — phone pe cafe ka menu khulta hai, category-wise, photo ke saath.",
          "Items select karta hai, quantity daalta hai, aur table number automatically order ke saath judta hai.",
          "Order counter pe ek request ban kar pahunchta hai — abhi tak ye sirf ek request hai, order nahi.",
          "Staff us request ko dekhta hai, check karta hai (stock, spelling, quantity), aur accept karta hai.",
          "Accept hote hi KOT print hota hai aur kitchen ko order chala jaata hai.",
        ]}
      />
      <P>
        Ye pura flow dus-pandrah second ka hota hai jab staff free ho. Fark
        sirf itna hai ki order seedha kitchen me nahi jaata — pehle counter
        pe dikhta hai.
      </P>

      <H2>Request-model vs auto-accept — aur chhote cafe ke liye sahi kaun sa</H2>
      <P>
        Bahut se QR ordering systems &ldquo;auto-accept&rdquo; pe chalte hain — customer
        submit kare, order seedha kitchen me chala jaaye, koi beech me check
        nahi karta. Sunne me tez lagta hai, lekin chhote cafe ke liye ye
        risky hai.
      </P>
      <Bullets
        items={[
          <>
            <Strong>Control</Strong> — agar koi item khatam ho chuka hai ya
            aaj menu se hata diya hai, request-model me staff wahin rok
            sakta hai. Auto-accept me wo order seedha kitchen tak chala
            jaata hai, aur phir customer ko manage karna padta hai.
          </>,
          <>
            <Strong>Galti pakadna</Strong> — customer galti se do baar tap
            kar de, ya galat table se order daal de — request stage pe ye
            pakad me aata hai. Ek baar KOT print ho gaya to sudharna mushkil
            hai.
          </>,
          <>
            Chhote cafe me staff kam hote hain aur wo hi sab kuch dekhte
            hain — is scale pe ek insaan ki nazar se guzarna nuksaan nahi,
            fayda hai.
          </>,
        ]}
      />
      <P>
        Isliye request-model — customer order bheje, staff accept kare, tab
        KOT bane — chhote-medium cafe ke liye zyada practical hai bade
        automatic ordering systems ke muqable.
      </P>

      <Callout label="SEEDHI BAAT">
        QR ordering waiter ki jagah nahi leti — order lena tez karti hai,
        service wahi rehti hai. Khana table tak koi na koi le hi jaayega,
        chai refill maangni ho to bolna hi padega. QR sirf order likhne aur
        counter tak pahunchane ka kaam halka karta hai.
      </Callout>

      <H2>Real faayde kya hain</H2>
      <P>
        Jab sahi tareeke se laga ho, to fark peak hours me sabse zyada
        dikhta hai:
      </P>
      <Bullets
        items={[
          "Waiter ke order lene ke chakkar kam ho jaate hain — customer khud apni speed pe menu dekh sakta hai, order type kar sakta hai.",
          "Galat order kam hote hain — haath se likhkar counter tak bolne me jo &ldquo;do chai, ek coffee&rdquo; kabhi &ldquo;teen chai&rdquo; ban jaata tha, wo likhit request me saaf dikhta hai.",
          "Peak hour throughput behtar hota hai — ek saath 4-5 table order daal sakte hain, staff ko ek-ek table pe jaakar poochna nahi padta.",
          "Table number order ke saath khud judta hai — &ldquo;ye kiska order tha&rdquo; wali confusion nahi hoti.",
        ]}
      />

      <PullQuote>
        QR ordering time bachaata hai order lene me — service ka time wahi
        rehta hai jo hai.
      </PullQuote>

      <H2>Kab QR ordering nahi lagani chahiye</H2>
      <P>
        Honestly bolein to har cafe ke liye QR ordering zaroori nahi. Kuch
        setups me ye extra kaam hi ban jaata hai:
      </P>
      <Bullets
        items={[
          <>
            <Strong>5-table ka chhota counter-service setup</Strong> — jahan
            owner khud order le raha hai ya sab kuch aankhon ke saamne ho
            raha hai, wahan QR ek extra step ban jaata hai jiska koi
            zyada fayda nahi.
          </>,
          <>
            <Strong>Sirf-takeaway ya sirf-counter dhandha</Strong> — agar
            customer table pe baith kar order hi nahi karta, to table QR ka
            matlab hi nahi banta.
          </>,
          "Agar staff QR ko manage karne ke liye time nahi nikal paate — request-model ka fayda tabhi hai jab koi usko dekh kar accept kare, warna requests pending padi rehti hain.",
        ]}
      />
      <P>
        Aisi jagah pehle basic billing aur KOT theek se chalne do — QR
        ordering baad me, jab table-service ka volume ho, tab jodna.
      </P>

      <H2>Shuru kaise kare</H2>
      <P>Agar table-service cafe hai aur QR lagana theek lag raha hai, to shuru simple rakho:</P>
      <Numbered
        items={[
          "Har table ke liye alag QR — laminate karke table pe fix karo, taaki table number automatically order ke saath aaye.",
          "Staff ko ek din practice do — request kaise dikhti hai, accept kaise karna hai, ye muh-zabani nahi, haath se karke sikhao.",
          "Pehle hafte dono tareeke chalao — jo customer QR use nahi karna chahta, uska order waise hi counter pe le lo. Force mat karo.",
          "Requests ko turant check karne ki aadat daalo — pending requests dher lagne lagein to poora fayda ulta ho jaata hai.",
        ]}
      />

      <Rule />

      <P>
        Chhote setup me QR ordering koi jaadu nahi hai — bas order lene ka
        tareeka thoda seedha ho jaata hai, staff pe se ek bojh halka hota
        hai. Baaki sab — service, khana, table pe le jaana — waisa hi rehta
        hai jaisa tha.
      </P>
    </Article>
  );
}
