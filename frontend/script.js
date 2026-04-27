async function getPin() {
    try {
        const res = await fetch('https://pin.it/22g4zVH4Y');
        const text = await res.text();
        const match = text.match(/v\.pinimg\.com[^\"]+\.mp4/);
        if(match) console.log('https://' + match[0]);
        else {
            const redirectMatch = text.match(/https:\/\/api\.pinterest\.com\/url_shortener\/[^\/]+\/redirect/);
            if (redirectMatch) {
               // try fetching redirect
               const res2 = await fetch(redirectMatch[0]);
               const text2 = await res2.text();
               const match2 = text2.match(/v\.pinimg\.com[^\"]+\.mp4/);
               if (match2) console.log('https://' + match2[0]);
               else console.log('Final url no match');
            } else {
               console.log('Not found');
            }
        }
    } catch(e) {
        console.error(e);
    }
}
getPin();
