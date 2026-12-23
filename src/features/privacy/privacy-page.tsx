import { PageHeader } from "@/shared/components/page-header";

const ISSUES_URL =
  "https://github.com/irshadnazree/just-invoicing-things/issues";

function IssuesLink() {
  return (
    <a className="jt-link" href={ISSUES_URL} rel="noreferrer" target="_blank">
      github.com/irshadnazree/just-invoicing-things/issues
    </a>
  );
}

function ScriptingInterface() {
  return <code className="jt-code">window.justInvoicingThings</code>;
}

/** The privacy notice in English and Bahasa Malaysia, as PDPA s.7(3) requires. */
export function PrivacyPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Privacy notice" />

      <p className="jt-muted text-sm">
        Last updated 23 December 2026 ·{" "}
        <a className="jt-link" href="#english">
          English
        </a>{" "}
        ·{" "}
        <a className="jt-link" href="#bahasa-malaysia" lang="ms">
          Bahasa Malaysia
        </a>
      </p>

      <article className="jt-prose scroll-mt-24" id="english">
        <h2 className="jt-h2">English</h2>
        <p>
          Ruxera Digital (Malaysia) runs finance.ruxera.com. This notice
          explains what personal data is processed when you use the site and
          your choices.
        </p>

        <h3 className="jt-h3">Data saved in your browser</h3>
        <p>
          What you type stays in your browser&apos;s storage on your device:
          your details, your clients&apos; names, addresses, ID numbers, contact
          details, amounts, bank details and receipts. Your light or dark theme
          choice is also saved there. We never receive this data.
        </p>
        <p>
          There are no accounts, sync, analytics, advertising or tracking code.
          You are responsible for your clients&apos; details under Malaysian
          data protection law.
        </p>

        <h3 className="jt-h3">Technical data from your visit</h3>
        <p>
          The site is hosted on Cloudflare. When you visit, your browser sends
          your IP address, browser details and the address of the page. The
          address of a saved document contains a random internal ID, not the
          document&apos;s content.
        </p>
        <p>
          Cloudflare, our hosting and security provider, receives and processes
          this data to show and protect the site. It may add a small security
          script, set a cookie to check that visitors are not bots, and receive
          a report if a request fails. We turned off our server request logs
          (Cloudflare Workers Logs). Cloudflare may still show us traffic and
          security reports with the IP addresses of checked or blocked requests.
        </p>

        <h3 className="jt-h3">Required and optional data</h3>
        <p>
          When you visit, your browser sends this technical data. If you do not
          want that, do not use the site. Typing into documents is your choice.
          Without those details, the document you print will be incomplete.
        </p>

        <h3 className="jt-h3">How to limit or delete data</h3>
        <ul className="list-disc">
          <li>Delete any document in the app.</li>
          <li>
            Clear the site&apos;s data in your browser. This deletes all your
            documents.
          </li>
          <li>
            Use a private window. Your documents are removed when you close it.
          </li>
        </ul>

        <h3 className="jt-h3">Other people, extensions and AI agents</h3>
        <p>
          Anyone who can use your browser can see your documents. The app has a
          scripting interface (<ScriptingInterface /> and WebMCP tools). AI
          agents and browser extensions that you run can read, create and change
          your documents. Only use ones you trust.
        </p>

        <h3 className="jt-h3">Backups and keeping records</h3>
        <p>
          Malaysian tax law requires invoices and business records to be kept
          for 7 years. The app cannot keep them if your browser data is cleared,
          so download backups. A backup file contains all your documents and is
          not encrypted. Keep it safe.
        </p>

        <h3 className="jt-h3">Access, correction and contact</h3>
        <p>
          You can ask to access or correct personal data we hold. Your documents
          stay on your device, not with us. For questions or requests, open an
          issue at <IssuesLink />. Issues are public, so do not put personal
          information in them.
        </p>
      </article>

      <hr className="border-line border-t" />

      <article className="jt-prose scroll-mt-24" id="bahasa-malaysia" lang="ms">
        <h2 className="jt-h2">Notis privasi</h2>
        <p>
          Ruxera Digital (Malaysia) mengendalikan finance.ruxera.com. Notis ini
          menerangkan data peribadi yang diproses apabila anda menggunakan laman
          ini serta pilihan anda.
        </p>

        <h3 className="jt-h3">Data yang disimpan dalam pelayar anda</h3>
        <p>
          Maklumat yang anda masukkan disimpan dalam storan pelayar pada peranti
          anda: butiran anda, nama pelanggan, alamat, nombor pengenalan, butiran
          hubungan, jumlah, butiran bank dan resit. Pilihan tema (cerah atau
          gelap) turut disimpan di situ. Kami tidak pernah menerima data ini.
        </p>
        <p>
          Tiada akaun, penyegerakan, analitik, pengiklanan atau kod penjejakan.
          Anda bertanggungjawab atas butiran pelanggan anda di bawah
          undang-undang perlindungan data Malaysia.
        </p>

        <h3 className="jt-h3">Data teknikal semasa anda melayari laman ini</h3>
        <p>
          Laman ini dihoskan di Cloudflare. Semasa anda melayarinya, pelayar
          anda menghantar alamat IP, butiran pelayar dan alamat halaman yang
          diminta. Alamat halaman dokumen tersimpan mengandungi ID dalaman
          rawak, bukan kandungannya.
        </p>
        <p>
          Cloudflare, penyedia pengehosan dan keselamatan kami, menerima dan
          memproses data ini untuk memaparkan dan melindungi laman ini.
          Cloudflare mungkin menambah skrip keselamatan kecil, menetapkan kuki
          bagi memastikan pelawat bukan bot, dan menerima laporan jika sesuatu
          permintaan gagal. Kami telah menyahaktifkan log permintaan pelayan
          kami (Cloudflare Workers Logs). Cloudflare masih boleh memaparkan
          kepada kami laporan trafik dan keselamatan, termasuk alamat IP bagi
          permintaan yang disemak atau disekat.
        </p>

        <h3 className="jt-h3">Data wajib dan pilihan</h3>
        <p>
          Semasa anda melayari laman ini, pelayar anda menghantar data teknikal
          ini. Jika anda tidak mahukannya, jangan gunakan laman ini. Mengisi
          dokumen adalah pilihan anda. Tanpa butiran tersebut, dokumen yang
          dicetak tidak akan lengkap.
        </p>

        <h3 className="jt-h3">Cara mengehadkan atau memadam data</h3>
        <ul className="list-disc">
          <li>Padam mana-mana dokumen dalam aplikasi.</li>
          <li>
            Kosongkan data laman ini dalam pelayar anda. Tindakan ini akan
            memadamkan semua dokumen anda.
          </li>
          <li>
            Gunakan tetingkap peribadi. Dokumen anda dipadamkan apabila anda
            menutupnya.
          </li>
        </ul>

        <h3 className="jt-h3">Orang lain, sambungan pelayar dan ejen AI</h3>
        <p>
          Sesiapa yang boleh menggunakan pelayar anda dapat melihat dokumen
          anda. Aplikasi ini mempunyai antara muka skrip (<ScriptingInterface />{" "}
          dan alat WebMCP). Ejen AI dan sambungan pelayar yang anda jalankan
          boleh membaca, mencipta dan mengubah dokumen anda. Gunakan hanya yang
          anda percayai.
        </p>

        <h3 className="jt-h3">Sandaran dan penyimpanan rekod</h3>
        <p>
          Undang-undang cukai Malaysia menghendaki invois dan rekod perniagaan
          disimpan selama 7 tahun. Aplikasi ini tidak dapat menyimpannya jika
          data pelayar dikosongkan, jadi muat turun sandaran. Fail sandaran
          mengandungi semua dokumen anda dan tidak disulitkan. Simpan dengan
          selamat.
        </p>

        <h3 className="jt-h3">Akses, pembetulan dan cara menghubungi kami</h3>
        <p>
          Anda boleh memohon untuk mengakses atau membetulkan data peribadi yang
          kami simpan. Dokumen anda disimpan pada peranti anda, bukan oleh kami.
          Untuk pertanyaan atau permohonan, buka isu di <IssuesLink />. Isu
          boleh dilihat oleh umum, jadi jangan masukkan maklumat peribadi di
          situ.
        </p>
      </article>
    </div>
  );
}
