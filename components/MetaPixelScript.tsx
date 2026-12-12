"use client";

import Script from "next/script";

interface MetaPixelScriptProps {
    strategy?: "afterInteractive" | "lazyOnload";
}

export function MetaPixelScript({
    strategy = "afterInteractive",
}: MetaPixelScriptProps) {
    const pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
    if (!pixelId) return null;

    return (
        <>
            <Script id="meta-pixel-init" strategy={strategy}>
                {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              var initData = { country: 'bd' };
              try {
                var extId = window.localStorage.getItem('nusrat_external_id');
                if (!extId) {
                  extId = (window.crypto && window.crypto.randomUUID)
                    ? window.crypto.randomUUID()
                    : ('nus_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10));
                  window.localStorage.setItem('nusrat_external_id', extId);
                }
                if (extId) initData.external_id = extId;
                var savedUserRaw = window.localStorage.getItem('nusrat_meta_user');
                if (savedUserRaw) {
                  var savedUser = JSON.parse(savedUserRaw);
                  if (savedUser && typeof savedUser === 'object') {
                    if (savedUser.ph) initData.ph = savedUser.ph;
                    if (savedUser.fn) initData.fn = savedUser.fn;
                    if (savedUser.ln) initData.ln = savedUser.ln;
                    if (savedUser.em) initData.em = savedUser.em;
                    if (savedUser.ct) initData.ct = savedUser.ct;
                  }
                }
              } catch (e) {}
              fbq('init', '${pixelId}', initData);
              fbq('track', 'PageView');
            `}
            </Script>
            <noscript>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    height="1"
                    width="1"
                    style={{ display: "none" }}
                    src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
                    alt=""
                />
            </noscript>
        </>
    );
}
