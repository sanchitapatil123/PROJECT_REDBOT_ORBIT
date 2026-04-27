const https = require('https');

async function getMp4() {
    const url = 'https://in.pinterest.com/pin/281756520433731437/';
    
    https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            const match = data.match(/https:\/\/[^"]+\.mp4/g);
            if (match && match.length > 0) {
                console.log(match[0]);
            } else {
                console.log('No mp4 found.');
            }
        });
    }).on('error', err => {
        console.error('Error:', err.message);
    });
}
getMp4();
