/* =========================================================
   NetDetective Lab: video lesson content
   Every beat has:  a = university-lecturer wording,  s = simple Grade 12 wording,
   v = what the animation does while that sentence is spoken.
   Both wordings always have the same number of beats so the animation lines up
   when a student asks for the simpler explanation.
   ========================================================= */
window.NDL_LESSONS = [

/* ---------------------------------------------------------- 1. OSI */
{
    id: 'osi', icon: '🧱', title: 'The OSI Model and Encapsulation', topic: 'OSI Model', level: 'Foundation', minutes: 7,
    summary: 'How the seven-layer reference model organises network communication, how data is wrapped on the way out, and how layers guide troubleshooting.',
    scenes: [
        {
            id: 'layers', title: 'Why we use layers', type: 'stack',
            beats: [
                { v: { hl: [] }, a: "Network communication is a complex engineering problem, so the International Organization for Standardization decomposed it into seven layers, collectively called the OSI reference model.", s: "Sending a message across the internet is a huge job, so it is split into seven smaller jobs, like stations on a factory assembly line." },
                { v: { hl: [7, 6, 5] }, a: "The upper three layers, Application, Presentation and Session, provide user-facing services, data formatting and dialogue control between applications.", s: "The top three layers are about the apps you use: what the app says, how the message is written, and keeping the conversation going." },
                { v: { hl: [4] }, a: "The Transport layer provides end-to-end delivery between processes using port numbers, with TCP offering reliability and UDP offering low latency.", s: "The middle layer makes sure the right app gets the data, like a receptionist who knows which office a parcel is for. TCP checks that everything arrived, while UDP just sends it fast." },
                { v: { hl: [3, 2, 1] }, a: "The lower three layers, Network, Data Link and Physical, move data between devices using IP addresses, MAC addresses and finally electrical, optical or radio signals.", s: "The bottom three layers are the delivery trucks and roads: the city address to find the right town, the local street name, and the actual road made of cable or Wi-Fi." }
            ],
            check: { q: "Which layer is responsible for end-to-end delivery between applications using port numbers?", o: ["Transport", "Network", "Data Link", "Presentation"], a: 0, why: "The Transport layer (Layer 4) uses port numbers to deliver data to the correct process.",
                easy: { q: "A receptionist who sends each parcel to the right office inside a building is most like which layer?", o: ["Transport", "Physical", "Presentation", "Network"], a: 0, why: "Transport is the layer that hands data to the right application, just like a receptionist hands a parcel to the right office." } },
            ex: [
                { a: "When you stream a lecture, the Application layer carries HTTP, the Transport layer uses TCP or QUIC, the Network layer uses IP, and the Data Link and Physical layers handle your Wi-Fi link.", s: "Think of sending a letter. You write it (application), put the apartment number on the envelope (transport), the post office adds the city address (network), and the truck driver carries it (physical)." },
                { a: "Layering allows independent evolution: you can replace Wi-Fi with Ethernet at Layers 1 and 2 without changing a web browser at Layer 7.", s: "It is like changing the tyres on a delivery van. The parcels and the addresses on them stay exactly the same." }
            ]
        },
        {
            id: 'encap', title: 'Encapsulation: wrapping the data', type: 'wrap',
            beats: [
                { v: { wrap: 0 }, a: "Encapsulation is the process by which each layer adds its own header to the data it receives from the layer above. At the top, we have application data, here an HTTP request.", s: "Imagine putting a letter in an envelope, then that envelope inside a bigger envelope. Each layer adds its own wrapping. We start with the message itself." },
                { v: { wrap: 1 }, a: "The Transport layer prepends a TCP header carrying source and destination port numbers and sequence information, producing a segment.", s: "First wrapper: a label with the app's door number, called a port, and a page number so the pieces can be put back in order. This is now called a segment." },
                { v: { wrap: 2 }, a: "The Network layer adds an IP header containing source and destination IP addresses, forming a packet that routers can forward between networks.", s: "Second wrapper: the street address of the sender and of the receiver. Now it is called a packet, and routers read this label to decide where to send it next." },
                { v: { wrap: 3 }, a: "Finally, the Data Link layer adds an Ethernet header with MAC addresses plus a frame check sequence, creating a frame that is transmitted as bits across the physical medium.", s: "Last wrapper: the name of the very next stop on this street, plus a check code to spot damage. Now it is a frame, and it travels as tiny electrical or light signals called bits." }
            ],
            check: { q: "What is the correct name for the protocol data unit created at the Network layer?", o: ["Packet", "Segment", "Frame", "Bit"], a: 0, why: "Layer 3 produces packets; Layer 4 produces segments, Layer 2 frames, and Layer 1 transmits bits.",
                easy: { q: "In the envelope story, the wrapper that carries the sender and receiver street addresses is called a...", o: ["Packet", "Frame", "Segment", "Bit"], a: 0, why: "The address wrapper is the IP header, and data wrapped with it is called a packet." } },
            ex: [
                { a: "A 1,460-byte slice of an HTTP response receives a 20-byte TCP header, a 20-byte IPv4 header and an 18-byte Ethernet header and trailer, giving a frame of roughly 1,518 bytes.", s: "Like mailing a gift: gift in a box, box in a courier bag, courier bag in a delivery van. At the other end, each wrapper is taken off in reverse order." },
                { a: "At the receiver, decapsulation reverses the process: the NIC verifies the frame check sequence, the IP layer checks the destination address, and TCP uses the port number to hand the payload to the correct socket.", s: "The receiver unwraps like opening a present: van, courier bag, box, gift. Each layer checks only its own label and then throws it away." }
            ]
        },
        {
            id: 'trouble', title: 'Using the layers to troubleshoot', type: 'stack',
            beats: [
                { v: { hl: [1], note: 'Symptom: no link light' }, a: "At Layer 1, if the link light is off, suspect a faulty cable, port or network interface card. Without a signal, no higher layer can function.", s: "No lights on the cable? Start here. If the road is broken, nothing can travel on it." },
                { v: { hl: [2], note: 'Symptom: constant broadcasts, wrong VLAN' }, a: "At Layer 2, switches forward frames by MAC address; misconfigured VLANs or a switching loop produce symptoms such as broadcast storms.", s: "This is the street level. Problems here look like the local post office sending parcels to the wrong building, or shouting the same message again and again until everyone is overwhelmed." },
                { v: { hl: [3], note: 'Symptom: local pings work, remote ones fail' }, a: "At Layer 3, an incorrect IP address, subnet mask or default gateway prevents routing, so hosts can communicate locally but not beyond their own subnet.", s: "A wrong city address or a wrong exit road. You can talk to your neighbours but nobody outside your area." },
                { v: { hl: [4, 5, 6, 7], note: 'Symptom: connection refused or timed out' }, a: "At Layers 4 to 7, a firewall blocking a port, or a stopped service, yields timeouts or refused connections even when every lower layer is healthy.", s: "Everything is connected, but the door of the right office is locked, or nobody is inside. The parcel arrives, but nobody accepts it." }
            ],
            check: { q: "A host can ping devices in its own subnet but none outside it. At which layer is the fault most likely?", o: ["Network (Layer 3)", "Physical (Layer 1)", "Data Link (Layer 2)", "Application (Layer 7)"], a: 0, why: "Local success with remote failure points to routing configuration at Layer 3, usually the default gateway or mask.",
                easy: { q: "You can chat with your neighbours but not with anyone in another city. What is probably wrong?", o: ["The exit road (gateway) or city address", "The electricity in your house", "The colour of your letters", "The size of your envelope"], a: 0, why: "Reaching only nearby people means the way out of your area, the gateway, is wrong or missing." } },
            ex: [
                { a: "A systematic approach is bottom-up: verify the link light, then the VLAN and MAC table, then IP configuration and routing, then ports and services.", s: "Check the road first, then the street, then the city address, and finally the office door. Fixing starts at the bottom and works up." },
                { a: "The 'ping 127.0.0.1' loopback test verifies the local TCP/IP stack, the default gateway test verifies Layer 3 reachability, and a telnet to a port verifies Layer 4.", s: "First check your own front door works, then the gate at the end of your street, then the shop door you want to reach." }
            ]
        }
    ]
},

/* ---------------------------------------------------------- 2. IP & SUBNETS */
{
    id: 'subnet', icon: '🧮', title: 'IPv4 Addressing and Subnet Masks', topic: 'Subnetting', level: 'Core', minutes: 8,
    summary: 'Binary structure of IPv4 addresses, how prefix lengths split network from host, and how to find network and broadcast addresses.',
    scenes: [
        {
            id: 'anatomy', title: 'The anatomy of an IPv4 address', type: 'bits', visual: { ip: '192.168.10.77', prefix: 26 },
            beats: [
                { v: { rows: ['ip'] }, a: "An IPv4 address is a 32-bit number, conventionally written as four octets in dotted-decimal notation. Here, 192.168.10.77 is shown in binary.", s: "An IP address is like a home address for a device, written as four numbers. Computers actually see it as thirty-two ones and zeros." },
                { v: { rows: ['ip'], octet: 3 }, a: "Each octet contains eight bits, so its value ranges from 0 to 255. Thirty-two bits give two to the power of 32, roughly 4.3 billion, possible addresses.", s: "Each number is made of eight on-off switches, so it can only go from 0 to 255. Four numbers like this give about four billion addresses." },
                { v: { rows: ['ip'], split: true, prefix: 24 }, a: "An address has two logical parts: a network portion that identifies the subnet, and a host portion that identifies the individual device within it.", s: "Just like a phone number has an area code and a personal number, the address has a network part and a device part." },
                { v: { rows: ['ip'], split: true, prefix: 26 }, a: "Where the boundary falls is not visible in the address itself. It is defined by a subnet mask or prefix length, and it can sit at any bit position.", s: "But where does the area code end? The address does not say. A second number called the mask draws the line, and the line can be moved." }
            ],
            check: { q: "How many bits does an IPv4 address contain?", o: ["32", "16", "64", "128"], a: 0, why: "IPv4 addresses are 32 bits long, written as four 8-bit octets. IPv6 uses 128 bits.",
                easy: { q: "An IP address is four numbers, and each number is made of 8 on-off switches. How many switches are there in total?", o: ["32", "8", "16", "64"], a: 0, why: "Four groups of eight switches make thirty-two." } },
            ex: [
                { a: "192.168.10.77 in binary is 11000000.10101000.00001010.01001101. The last octet is 64 plus 8 plus 4 plus 1, which equals 77.", s: "Take 77: 64 plus 8 plus 4 plus 1 makes 77, so the switches for 64, 8, 4 and 1 are on, and the rest are off. That gives 01001101." },
                { a: "IPv6 extends the address space to 128 bits, written in hexadecimal, to resolve IPv4 address exhaustion.", s: "We ran out of home addresses, so IPv6 invented much longer ones, enough to give every grain of sand on Earth its own." }
            ]
        },
        {
            id: 'mask', title: 'Subnet masks and prefix length', type: 'bits', visual: { ip: '192.168.10.77', prefix: 26 },
            beats: [
                { v: { rows: ['ip', 'mask'] }, a: "A subnet mask is a 32-bit pattern in which consecutive ones mark the network portion and zeros mark the host portion. The prefix length, written after a slash, counts the ones.", s: "The mask is like a stencil laid over the address. Ones say 'this part is the neighbourhood', zeros say 'this part is the individual device'." },
                { v: { rows: ['ip', 'mask'], split: true }, a: "Here the prefix is slash 26: twenty-six ones followed by six zeros, which is 255.255.255.192 in dotted-decimal notation.", s: "Here the stencil covers twenty-six switches. Written as normal numbers, that mask is 255.255.255.192." },
                { v: { rows: ['ip', 'mask'], split: true, hosts: true }, a: "Six host bits yield two to the power of six, or 64 addresses, in each subnet of this size.", s: "Six switches are left for devices. Six switches can make 64 different patterns, so this neighbourhood has 64 addresses." },
                { v: { rows: ['ip', 'mask'], split: true, hosts: true, note: '64 - 2 = 62 usable hosts' }, a: "Two of those are reserved: the all-zeros host pattern is the network address and the all-ones pattern is the broadcast address, leaving 62 usable host addresses.", s: "Two addresses are special: the first is the name of the neighbourhood and the last is used to shout to everyone. That leaves 62 for real devices." }
            ],
            check: { q: "How many usable host addresses does a /26 subnet provide?", o: ["62", "64", "60", "30"], a: 0, why: "A /26 leaves 6 host bits: 2^6 = 64 addresses, minus the network and broadcast addresses gives 62.",
                easy: { q: "A neighbourhood has 64 addresses, but 2 are reserved. How many devices can live there?", o: ["62", "64", "66", "32"], a: 0, why: "64 minus the 2 special addresses leaves 62 for devices." } },
            ex: [
                { a: "A /24 has eight host bits, giving 2^8 minus 2 equals 254 usable hosts. A /30 has two host bits and therefore only 2 usable hosts, which suits a point-to-point link.", s: "A small flat only needs two addresses, which is a slash 30. A school needs hundreds, which is a slash 24. You pick the size that fits." },
                { a: "To fit 50 hosts, find the smallest power of two that is at least 52: that is 64, which is 2^6, so six host bits and a prefix of /26.", s: "Need space for 50 devices? Count 1, 2, 4, 8, 16, 32, 64. Sixty-four is the first number bigger than 52, and that is six switches, so slash 26." }
            ]
        },
        {
            id: 'netaddr', title: 'Finding the network address', type: 'bits', visual: { ip: '192.168.10.77', prefix: 26 },
            beats: [
                { v: { rows: ['ip', 'mask'], split: true }, a: "To determine which subnet a host belongs to, the device performs a bitwise AND between its IP address and the subnet mask.", s: "To find the neighbourhood, the computer lays the stencil over the address and keeps only what shows through." },
                { v: { rows: ['ip', 'mask', 'net'], split: true }, a: "A result bit is one only if both the address bit and the mask bit are one, so every host bit is forced to zero.", s: "Switches under the covered part are turned off. Whatever the stencil covers becomes zero." },
                { v: { rows: ['ip', 'mask', 'net'], split: true, note: 'Network address = 192.168.10.64' }, a: "The result, 192.168.10.64, is the network address. Every host that produces the same result is in the same subnet and can communicate without a router.", s: "The answer, 192.168.10.64, is the name of the neighbourhood. Everyone with the same answer lives together and can chat directly." },
                { v: { rows: ['ip', 'mask', 'net', 'bc'], split: true, note: 'Usable range: .65 to .126' }, a: "Setting all host bits to one gives the broadcast address, 192.168.10.127, so the usable host range runs from .65 to .126.", s: "Turn all the covered switches on and you get the shouting address, .127. Real devices live between .65 and .126." }
            ],
            check: { q: "What is the network address of 192.168.10.77/26?", o: ["192.168.10.64", "192.168.10.0", "192.168.10.76", "192.168.10.128"], a: 0, why: "The block size is 64, and 77 falls in the block that starts at 64, so the network address is 192.168.10.64.",
                easy: { q: "Blocks of 64 start at 0, 64, 128 and 192. Which block does the number 77 fall in? Give the first address of that block.", o: ["64", "0", "128", "77"], a: 0, why: "77 is between 64 and 127, so its block starts at 64." } },
            ex: [
                { a: "Are 10.0.0.200/25 and 10.0.0.20/25 in the same subnet? A /25 splits the range into .0 to .127 and .128 to .255, so no: they sit in different subnets and need a router.", s: "The street is cut into two halves, 0 to 127 and 128 to 255. Twenty is in the first half and 200 is in the second, so they live in different neighbourhoods." },
                { a: "A host applies this AND operation to decide whether to ARP for the destination directly or to send the packet to its default gateway.", s: "Before sending, a computer asks itself: is this person in my neighbourhood? If yes, deliver directly. If no, hand it to the exit road, the gateway." }
            ]
        }
    ]
},

/* ---------------------------------------------------------- 3. DNS */
{
    id: 'dns', icon: '📒', title: 'The Domain Name System', topic: 'DNS', level: 'Core', minutes: 8,
    summary: 'Hierarchical name resolution from stub resolver to authoritative server, caching, and how DNS can fail or be attacked.',
    scenes: [
        {
            id: 'why', title: 'Why names need translating', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 90, y: 250, icon: '🖥️', label: 'Your PC' },
                    { id: 'web', x: 550, y: 250, icon: '🗄️', label: 'Web server', simple: 'The website' },
                    { id: 'res', x: 110, y: 85, icon: '📒', label: 'Resolver', simple: 'Phonebook helper' },
                    { id: 'root', x: 270, y: 85, icon: '🌍', label: 'Root server', simple: 'Head librarian' },
                    { id: 'tld', x: 430, y: 85, icon: '📚', label: '.com server', simple: 'Section librarian' },
                    { id: 'auth', x: 570, y: 85, icon: '🗂️', label: 'Authoritative', simple: 'Shop address book' }
                ],
                links: [['pc', 'web'], ['res', 'root'], ['root', 'tld'], ['tld', 'auth']]
            },
            beats: [
                { v: { show: ['pc'] }, a: "Humans remember names, but routers forward packets using IP addresses, so a translation mechanism is required. That mechanism is the Domain Name System, or DNS.", s: "People are good at remembering names like google.com, but computers need numbers. DNS is the phonebook that turns a name into a number." },
                { v: { show: ['web'], tag: { web: '203.0.113.10' }, send: [{ f: 'pc', t: 'web', text: '203.0.113.10', c: 'cyan' }] }, a: "Without DNS, you would have to type 203.0.113.10 into your browser instead of the name www.example.com.", s: "Without it, you would have to type a long number instead of a website name, like having to memorise every friend's phone number." },
                { v: { show: ['res', 'root', 'tld', 'auth'], banner: 'A hierarchy of servers' }, a: "DNS is a hierarchical, distributed database. No single server holds every record; responsibility is delegated from the root down to the authoritative servers of each domain.", s: "No single phonebook holds every name in the world. The information is shared out across many servers, each looking after its own part." },
                { v: { tag: { res: 'cache: TTL 3600s' }, glow: ['res'] }, a: "This design provides scalability and fault tolerance, and resolvers use caching with time-to-live values to reduce load and latency.", s: "Spreading it out means it never gets overloaded, and the helpers remember recent answers for a while so they do not need to keep asking." }
            ],
            check: { q: "What is the main purpose of DNS?", o: ["Translate domain names into IP addresses", "Assign IP addresses automatically", "Encrypt web traffic", "Forward packets between networks"], a: 0, why: "DNS resolves human-friendly names to IP addresses, while DHCP assigns addresses and routers forward packets.",
                easy: { q: "Which job does the internet phonebook do?", o: ["Turns a website name into a number", "Makes your Wi-Fi faster", "Keeps your photos safe", "Charges your phone"], a: 0, why: "DNS is the phonebook that turns names into numbers." } },
            ex: [
                { a: "Typing 'ping www.example.com' triggers a DNS query for an A record before any ICMP packet is sent; if the lookup fails, no ping is attempted.", s: "You must look up the phone number before you can make the call. If the phonebook cannot find the name, the call is never made." },
                { a: "Records have types: A maps a name to an IPv4 address, AAAA to IPv6, MX to a mail server, CNAME to another name, and NS to a name server.", s: "A phonebook has different sections: one for home numbers, one for mailboxes, and one for nicknames that point to other entries." }
            ]
        },
        {
            id: 'resolve', title: 'Recursive resolution step by step', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 70, y: 200, icon: '🖥️', label: 'Your PC' },
                    { id: 'res', x: 240, y: 200, icon: '📒', label: 'Resolver', simple: 'Phonebook helper' },
                    { id: 'root', x: 450, y: 65, icon: '🌍', label: 'Root server', simple: 'Head librarian' },
                    { id: 'tld', x: 575, y: 200, icon: '📚', label: '.com server', simple: 'Section librarian' },
                    { id: 'auth', x: 450, y: 320, icon: '🗂️', label: 'Authoritative', simple: 'Shop address book' }
                ],
                links: [['pc', 'res'], ['res', 'root'], ['res', 'tld'], ['res', 'auth']]
            },
            beats: [
                { v: { show: ['pc', 'res'], banner: '1 · Recursive query', send: [{ f: 'pc', t: 'res', text: 'A? www.example.com', simple: 'Number for example.com?', c: 'cyan' }] }, a: "The client's stub resolver sends a recursive query to its configured resolver, asking for the A record of www.example.com.", s: "Your computer asks its helper: 'What is the number for www.example.com?'" },
                { v: { show: ['root'], banner: '2 · Ask the root', send: [{ f: 'res', t: 'root', text: 'www.example.com?', c: 'cyan' }, { f: 'root', t: 'res', text: 'Ask .com', c: 'purple' }] }, a: "If the answer is not cached, the resolver performs iterative queries, beginning with a root server, which replies with a referral to the .com top-level-domain servers.", s: "The helper does not know, so it asks the head librarian, who says: 'I do not know, but the .com section knows who to ask.'" },
                { v: { show: ['tld'], banner: '3 · Ask the TLD', send: [{ f: 'res', t: 'tld', text: 'www.example.com?', c: 'cyan' }, { f: 'tld', t: 'res', text: 'ns1.example.com', c: 'purple' }] }, a: "The TLD server does not hold the record either, but it refers the resolver to the authoritative name server for example.com.", s: "The .com section does not have the number either, but it points to the shop's own address book." },
                { v: { show: ['auth'], banner: '4 · Authoritative answer', tag: { pc: '203.0.113.10' }, send: [{ f: 'res', t: 'auth', text: 'A? www.example.com', c: 'cyan' }, { f: 'auth', t: 'res', text: '203.0.113.10 TTL 3600', c: 'green' }, { f: 'res', t: 'pc', text: '203.0.113.10', c: 'green' }] }, a: "The authoritative server returns the A record with a time-to-live. The resolver caches it and returns the answer to the client, which can then open a TCP connection to that address.", s: "The shop's address book gives the number. The helper writes it down for next time and tells you. Now your computer can visit the website." }
            ],
            check: { q: "Which server finally provides the IP address for www.example.com?", o: ["The authoritative name server", "The root server", "The TLD server", "The client's stub resolver"], a: 0, why: "Root and TLD servers only refer the resolver onward; the authoritative server holds the actual record.",
                easy: { q: "Who really knows the number: the head librarian, the section librarian, or the shop's own address book?", o: ["The shop's own address book", "The head librarian", "The section librarian", "Your next-door neighbour"], a: 0, why: "The first two only point you in the right direction. The shop's own book has the real number." } },
            ex: [
                { a: "The command 'dig +trace example.com' shows the whole chain, from root servers to TLD servers to the authoritative servers.", s: "It is like asking directions in a strange town. The first person says 'ask in the next street', then 'ask at the market', until someone says 'it is the red house on the left'." },
                { a: "A TTL of 300 seconds means resolvers may cache a record for five minutes, so lowering the TTL before a server migration speeds up propagation.", s: "A helper remembers the number for five minutes. If the shop moves, people may still go to the old address until their memory runs out." }
            ]
        },
        {
            id: 'attacks', title: 'When DNS fails or is attacked', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 80, y: 220, icon: '🖥️', label: 'Your PC' },
                    { id: 'res', x: 280, y: 220, icon: '📒', label: 'Resolver', simple: 'Phonebook helper' },
                    { id: 'auth', x: 550, y: 220, icon: '🗂️', label: 'Authoritative', simple: 'Shop address book' },
                    { id: 'atk', x: 380, y: 60, icon: '😈', label: 'Attacker', simple: 'Trickster' }
                ],
                links: [['pc', 'res'], ['res', 'auth'], ['atk', 'res']]
            },
            beats: [
                { v: { show: ['pc', 'res'], send: [{ f: 'pc', t: 'res', text: 'A? www.example.com', simple: 'Number for example.com?', c: 'cyan', drop: true }], x: ['res'], banner: 'Resolver not answering' }, a: "If the resolver is unreachable or misconfigured, name lookups time out even though IP connectivity is intact, so pinging 8.8.8.8 succeeds while pinging a hostname fails.", s: "If the helper is asleep, you can still call numbers but not names. That is how you spot a DNS problem." },
                { v: { show: ['atk', 'auth'], unx: ['res'], banner: 'DNS cache poisoning', send: [{ f: 'atk', t: 'res', text: 'FAKE: 6.6.6.6', c: 'red' }], tag: { res: 'cache: 6.6.6.6 ✖' } }, a: "In DNS cache poisoning, an attacker injects a forged response so that the resolver caches a malicious IP address for a legitimate name.", s: "A trickster whispers a fake number to the helper, who writes it in the notebook as if it were true." },
                { v: { send: [{ f: 'res', t: 'pc', text: '6.6.6.6', c: 'red' }], tag: { pc: 'sent to 6.6.6.6' }, banner: 'Victims redirected' }, a: "Subsequent clients are then redirected to an attacker-controlled server, enabling phishing or credential theft.", s: "Now everyone who asks the helper is sent to the trickster's fake shop, where their passwords can be stolen." },
                { v: { tag: { res: 'DNSSEC ✓ signed', pc: '' }, glow: ['res', 'auth'], banner: 'Defence: DNSSEC', send: [{ f: 'auth', t: 'res', text: '203.0.113.10 + signature', c: 'green' }] }, a: "Mitigations include DNSSEC, which digitally signs records so forged answers are rejected, as well as randomised source ports and transaction identifiers, and the use of trusted resolvers.", s: "The fix is to put a tamper-proof seal on every answer, called DNSSEC, so the helper can tell a real answer from a fake one." }
            ],
            check: { q: "Which technology cryptographically signs DNS records to defend against forged responses?", o: ["DNSSEC", "DHCP snooping", "NAT", "Spanning Tree Protocol"], a: 0, why: "DNSSEC adds digital signatures to DNS data so resolvers can verify authenticity.",
                easy: { q: "What works like a tamper-proof seal on DNS answers?", o: ["DNSSEC", "A longer cable", "A faster Wi-Fi router", "A bigger hard drive"], a: 0, why: "DNSSEC puts a digital seal on answers so fakes are caught." } },
            ex: [
                { a: "A quick diagnostic: if 'ping 8.8.8.8' works but 'nslookup example.com' times out, the fault lies with the configured DNS server, not with routing.", s: "If you can ring a friend by number but the phonebook will not open, the phone is fine. It is only the phonebook that is broken." },
                { a: "Public resolvers such as 1.1.1.1 and 8.8.8.8 support modern protections, and DNS over HTTPS encrypts queries so on-path observers cannot read them.", s: "Using a trusted phonebook and sending your question in a sealed envelope means nobody on the way can peek at which names you look up." }
            ]
        }
    ]
},

/* ---------------------------------------------------------- 4. DHCP */
{
    id: 'dhcp', icon: '🏷️', title: 'DHCP: Automatic Network Configuration', topic: 'DHCP', level: 'Core', minutes: 7,
    summary: 'Why hosts lease their IP configuration, the DORA exchange, and how rogue servers and failures are handled.',
    scenes: [
        {
            id: 'why', title: 'The problem DHCP solves', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 110, y: 200, icon: '💻', label: 'New laptop' },
                    { id: 'srv', x: 530, y: 200, icon: '🏷️', label: 'DHCP server', simple: 'Receptionist' }
                ],
                links: [['pc', 'srv']]
            },
            beats: [
                { v: { show: ['pc'], tag: { pc: 'IP: none yet' } }, a: "Every host requires an IP address, subnet mask, default gateway and DNS server before it can communicate. Configuring these by hand does not scale to hundreds of devices.", s: "A new laptop joins the Wi-Fi. It needs an address, but who gives it one? Typing them in by hand for hundreds of devices would be a nightmare." },
                { v: { show: ['srv'], glow: ['srv'] }, a: "The Dynamic Host Configuration Protocol automates this by leasing configuration from a pool managed by a DHCP server.", s: "DHCP works like a hotel receptionist who hands every new guest a room number from a list." },
                { v: { tag: { srv: 'pool .10 to .99' } }, a: "The server maintains a scope, for example 192.168.1.10 through 192.168.1.99, and records each lease against the client's MAC address.", s: "The receptionist has a list of free rooms and writes down who got which one." },
                { v: { glow: ['srv'], banner: 'Leases are temporary' }, a: "Leases are temporary, so unused addresses return to the pool automatically when a client leaves the network.", s: "Guests check out after a while, so the room can be reused. Addresses are borrowed, not owned." }
            ],
            check: { q: "What does a DHCP server provide to a client?", o: ["Automatic IP configuration on a lease", "Translation of names to addresses", "Encryption of all traffic", "Physical network connectivity"], a: 0, why: "DHCP leases an IP address, mask, gateway and DNS settings to clients.",
                easy: { q: "A hotel receptionist who hands out room numbers is most like which network service?", o: ["DHCP", "DNS", "A cable", "A printer"], a: 0, why: "DHCP hands out addresses just like a receptionist hands out rooms." } },
            ex: [
                { a: "A home router typically runs a DHCP server with a scope such as 192.168.0.100 to 192.168.0.199 and a lease time of 24 hours.", s: "Your home router is the receptionist for your house. Every phone and laptop that joins gets a room number for the day." },
                { a: "A DHCP reservation binds a MAC address to a fixed IP, so a printer always receives the same address without manual configuration.", s: "It is like permanently reserving room 12 for a regular guest. They always get the same room, but the receptionist still manages the list." }
            ]
        },
        {
            id: 'dora', title: 'The DORA exchange', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 110, y: 200, icon: '💻', label: 'Client', simple: 'New laptop' },
                    { id: 'srv', x: 530, y: 200, icon: '🏷️', label: 'DHCP server', simple: 'Receptionist' }
                ],
                links: [['pc', 'srv']]
            },
            beats: [
                { v: { show: ['pc', 'srv'], banner: 'D · DISCOVER', tag: { pc: 'IP: 0.0.0.0' }, send: [{ f: 'pc', t: 'srv', text: 'DISCOVER (broadcast)', c: 'cyan' }] }, a: "The client has no address, so it broadcasts a DHCPDISCOVER from 0.0.0.0 to 255.255.255.255 on UDP port 67, asking whether any server can configure it.", s: "The laptop shouts into the room: 'Is there a DHCP server out here? I need an address!'" },
                { v: { banner: 'O · OFFER', send: [{ f: 'srv', t: 'pc', text: 'OFFER 192.168.1.50', c: 'purple' }] }, a: "A DHCP server replies with a DHCPOFFER proposing an address, together with the mask, gateway, DNS servers and lease duration.", s: "The receptionist replies: 'You can have room 50. Here is the exit door and the phonebook too.'" },
                { v: { banner: 'R · REQUEST', send: [{ f: 'pc', t: 'srv', text: 'REQUEST 192.168.1.50', c: 'cyan' }] }, a: "The client broadcasts a DHCPREQUEST formally accepting that offer, which also informs any other DHCP servers that their offers were declined.", s: "The laptop says: 'Yes please, I will take room 50!' loudly enough that any other receptionists know they were not chosen." },
                { v: { banner: 'A · ACKNOWLEDGE', tag: { pc: '192.168.1.50/24' }, glow: ['pc'], send: [{ f: 'srv', t: 'pc', text: 'ACK lease 8h', c: 'green' }] }, a: "The server finalises the lease with a DHCPACK, and the client configures its interface. It will attempt to renew after half of the lease time has elapsed.", s: "The receptionist confirms and writes it down. The laptop now has its address and can start using the network." }
            ],
            check: { q: "What is the correct order of the DHCP process?", o: ["Discover, Offer, Request, Acknowledge", "Request, Discover, Acknowledge, Offer", "Offer, Request, Discover, Acknowledge", "Acknowledge, Offer, Discover, Request"], a: 0, why: "The process is remembered as DORA: Discover, Offer, Request, Acknowledge.",
                easy: { q: "In the hotel story, who speaks first: the guest shouting 'I need a room!' or the receptionist offering one?", o: ["The guest shouts first (Discover)", "The receptionist offers first", "Nobody speaks", "The guest leaves"], a: 0, why: "The guest must ask first. That first shout is the Discover message." } },
            ex: [
                { a: "In Wireshark, the filter 'dhcp' shows the four packets. Discover and Request are broadcasts because the client does not yet have a usable IP address.", s: "It is like walking into a dark room and shouting hello. You do not know anyone's name yet, so you have to shout to everyone." },
                { a: "At fifty percent of the lease the client unicasts a DHCPREQUEST to renew, and at eighty-seven and a half percent it broadcasts to any server.", s: "Halfway through your stay you ask the same receptionist to extend. If they have vanished, you ask anyone nearby near the end of your stay." }
            ]
        },
        {
            id: 'attacks', title: 'When DHCP goes wrong', type: 'net',
            visual: {
                nodes: [
                    { id: 'pc', x: 90, y: 200, icon: '💻', label: 'Client', simple: 'Laptop' },
                    { id: 'srv', x: 550, y: 90, icon: '🏷️', label: 'Real DHCP', simple: 'Real receptionist' },
                    { id: 'rogue', x: 550, y: 310, icon: '😈', label: 'Rogue DHCP', simple: 'Fake receptionist' }
                ],
                links: [['pc', 'srv'], ['pc', 'rogue']]
            },
            beats: [
                { v: { show: ['pc', 'srv'], send: [{ f: 'pc', t: 'srv', text: 'DISCOVER', c: 'cyan', drop: true }], x: ['srv'], tag: { pc: '169.254.37.12' }, banner: 'No server answers' }, a: "If no server answers, Windows falls back to Automatic Private IP Addressing in the 169.254.0.0/16 range, which permits only local communication.", s: "If the receptionist is away, the laptop gives itself a temporary room number that only works with neighbours. There is no internet." },
                { v: { show: ['rogue'], unx: ['srv'], banner: 'Rogue DHCP server', send: [{ f: 'rogue', t: 'pc', text: 'OFFER gw = attacker', c: 'red' }], tag: { pc: 'gateway: attacker' } }, a: "A rogue DHCP server can answer faster than the legitimate one, supplying a malicious default gateway or DNS server to the client.", s: "A fake receptionist answers first and says: 'Here is your room, and use ME as your exit door.'" },
                { v: { send: [{ f: 'pc', t: 'rogue', text: 'all traffic', c: 'red' }, { f: 'rogue', t: 'srv', text: 'forwarded', c: 'red' }], banner: 'Man-in-the-middle' }, a: "The attacker is now in a man-in-the-middle position, able to observe or alter the victim's traffic without ever compromising the victim's machine.", s: "All the guest's mail now passes through the fake receptionist, who reads it before passing it on." },
                { v: { tag: { pc: '', srv: 'trusted port ✓' }, glow: ['srv'], banner: 'Defence: DHCP snooping', send: [{ f: 'rogue', t: 'pc', text: 'OFFER blocked', c: 'red', drop: true }] }, a: "DHCP snooping on managed switches defends against this by accepting DHCP server replies only on designated trusted ports, while port security limits starvation attacks.", s: "The building manager only lets the real receptionist's desk hand out rooms. Offers from anywhere else are ignored." }
            ],
            check: { q: "Which switch feature blocks DHCP offers that arrive on untrusted ports?", o: ["DHCP snooping", "Storm control", "Port mirroring", "VLAN trunking"], a: 0, why: "DHCP snooping classifies ports as trusted or untrusted and drops server messages from untrusted ones.",
                easy: { q: "A building manager who only allows the real receptionist to hand out rooms is like which defence?", o: ["DHCP snooping", "A louder alarm", "A faster lift", "A bigger lobby"], a: 0, why: "DHCP snooping trusts only the real DHCP server." } },
            ex: [
                { a: "An address beginning 169.254 on a workstation is a diagnostic clue that DHCP failed, so check the server, the VLAN assignment and whether the pool is exhausted.", s: "If your laptop shows a strange address starting with 169.254, it means it never got a proper room number from the receptionist." },
                { a: "In a DHCP starvation attack, a client forges many MAC addresses to exhaust the pool, which port security and DHCP snooping rate limits help prevent.", s: "Imagine someone pretending to be a thousand guests to use up every room so real guests get none. The manager limits how many guests one door can bring." }
            ]
        }
    ]
},

/* ---------------------------------------------------------- 5. TCP */
{
    id: 'tcp', icon: '🤝', title: 'TCP: Reliable Delivery and Attacks', topic: 'TCP/UDP', level: 'Intermediate', minutes: 8,
    summary: 'The three-way handshake, acknowledgements and retransmission, and how a SYN flood exploits half-open connections.',
    scenes: [
        {
            id: 'handshake', title: 'The three-way handshake', type: 'net',
            visual: {
                nodes: [
                    { id: 'cl', x: 100, y: 200, icon: '🖥️', label: 'Client', simple: 'You' },
                    { id: 'sv', x: 540, y: 200, icon: '🗄️', label: 'Server', simple: 'The website' }
                ],
                links: [['cl', 'sv']]
            },
            beats: [
                { v: { show: ['cl', 'sv'], banner: 'Connection-oriented' }, a: "TCP is a connection-oriented transport protocol. Before any application data flows, both hosts must synchronise their initial sequence numbers.", s: "TCP is like a phone call. Before you start talking, you make sure the other person has picked up." },
                { v: { banner: '1 · SYN', send: [{ f: 'cl', t: 'sv', text: 'SYN seq=1000', c: 'cyan' }] }, a: "The client sends a segment with the SYN flag set and its initial sequence number, in this example 1000.", s: "Step one: 'Hello, can we talk?' That is the SYN." },
                { v: { banner: '2 · SYN-ACK', send: [{ f: 'sv', t: 'cl', text: 'SYN-ACK seq=5000 ack=1001', c: 'purple' }] }, a: "The server answers with the SYN and ACK flags set. It chooses its own sequence number and acknowledges 1001, which is the client's number plus one.", s: "Step two: 'Yes, I can hear you. Can you hear me?' That is the SYN-ACK." },
                { v: { banner: '3 · ACK', send: [{ f: 'cl', t: 'sv', text: 'ACK ack=5001', c: 'green' }], tag: { cl: 'ESTABLISHED', sv: 'ESTABLISHED' }, glow: ['cl', 'sv'] }, a: "The client acknowledges 5001, and both ends enter the ESTABLISHED state. This exchange is called the three-way handshake.", s: "Step three: 'Yes, I can hear you!' That is the ACK. Now the call is on and data can flow." }
            ],
            check: { q: "What are the three steps of the TCP handshake, in order?", o: ["SYN, SYN-ACK, ACK", "ACK, SYN, FIN", "SYN, ACK, FIN", "GET, POST, ACK"], a: 0, why: "The client sends SYN, the server replies SYN-ACK, and the client completes it with ACK.",
                easy: { q: "In the phone call story, the first step is 'Hello, can we talk?'. Which TCP word is that?", o: ["SYN", "ACK", "FIN", "RST"], a: 0, why: "SYN is the opening hello that starts a TCP connection." } },
            ex: [
                { a: "Sequence numbers let the receiver reorder segments and detect loss. An acknowledgement of 1001 means that every byte up to 1000 has been received.", s: "It is like numbering the pages of a book you post in pieces, so the reader can put them in order and ask for any missing page." },
                { a: "A 'connection refused' response (a TCP RST) means no process listens on that port, whereas a timeout usually means a firewall silently dropped the SYN.", s: "Refused: you knocked and someone said 'nobody lives here'. Timeout: you knocked and heard nothing at all." }
            ]
        },
        {
            id: 'reliable', title: 'Acknowledgements and retransmission', type: 'net',
            visual: {
                nodes: [
                    { id: 'cl', x: 100, y: 200, icon: '🖥️', label: 'Sender', simple: 'Sender' },
                    { id: 'sv', x: 540, y: 200, icon: '🗄️', label: 'Receiver', simple: 'Receiver' }
                ],
                links: [['cl', 'sv']]
            },
            beats: [
                { v: { show: ['cl', 'sv'], banner: 'Data transfer', send: [{ f: 'cl', t: 'sv', text: 'DATA seq=1001 (1460 B)', simple: 'Piece number 1', c: 'cyan' }] }, a: "After the handshake, the sender transmits data segments, each identified by a sequence number that marks its position in the byte stream.", s: "Now the web page is sent in small pieces, and every piece is numbered." },
                { v: { send: [{ f: 'sv', t: 'cl', text: 'ACK 2461', simple: 'Got it, send number 2', c: 'green' }] }, a: "The receiver sends cumulative acknowledgements indicating the next byte it expects to receive.", s: "The receiver replies: 'Got it. Send me number two next.'" },
                { v: { send: [{ f: 'cl', t: 'sv', text: 'DATA seq=2461', simple: 'Piece number 2', c: 'cyan', drop: true }], banner: 'Segment lost in transit' }, a: "If a segment is lost, no acknowledgement arrives before the retransmission timeout expires.", s: "If a piece gets lost on the way, the 'got it' message never comes back." },
                { v: { banner: 'Retransmission', send: [{ f: 'cl', t: 'sv', text: 'RETRANSMIT seq=2461', simple: 'Piece number 2 again', c: 'purple' }, { f: 'sv', t: 'cl', text: 'ACK 3921', simple: 'Got it!', c: 'green' }] }, a: "The sender retransmits the segment. This is how TCP achieves reliability over an unreliable IP network, while flow control and congestion control adjust the sending rate.", s: "After waiting a little, the sender sends the missing piece again. That is why web pages still load correctly even on bad Wi-Fi." }
            ],
            check: { q: "How does TCP detect that a segment was lost?", o: ["No acknowledgement arrives before the retransmission timer expires", "The IP header reports the loss", "The switch notifies the sender", "DNS returns an error"], a: 0, why: "TCP relies on acknowledgements and timers, retransmitting data that is not acknowledged in time.",
                easy: { q: "How does the sender find out that a piece did not arrive?", o: ["The 'got it' message never comes back", "The cable turns red", "The router phones the sender", "The page changes colour"], a: 0, why: "No 'got it' reply means the piece is probably lost, so it is sent again." } },
            ex: [
                { a: "UDP omits these mechanisms, so a lost voice packet is simply skipped, which is acceptable for real-time calls where late data is useless.", s: "On a live call you would rather skip one missing word than pause the whole call to wait for it." },
                { a: "Congestion control, using slow start and additive-increase multiplicative-decrease, halves the sending window on loss to protect the network.", s: "If the road is jammed, sensible drivers slow down so the traffic can recover, and then speed up gently again." }
            ]
        },
        {
            id: 'synflood', title: 'The SYN flood attack', type: 'net',
            visual: {
                nodes: [
                    { id: 'atk', x: 90, y: 200, icon: '😈', label: 'Attacker', simple: 'Trickster' },
                    { id: 'sv', x: 540, y: 200, icon: '🗄️', label: 'Web server', simple: 'The shop' },
                    { id: 'usr', x: 320, y: 320, icon: '🙂', label: 'Real visitor', simple: 'Real customer' }
                ],
                links: [['atk', 'sv'], ['usr', 'sv']]
            },
            beats: [
                { v: { show: ['atk', 'sv'], banner: 'SYN flood', send: [{ f: 'atk', t: 'sv', text: 'SYN (spoofed)', c: 'red' }, { f: 'atk', t: 'sv', text: 'SYN (spoofed)', c: 'red' }, { f: 'atk', t: 'sv', text: 'SYN (spoofed)', c: 'red' }] }, a: "A SYN flood is a denial-of-service attack that exploits the handshake. The attacker sends many SYN segments, often with spoofed source addresses.", s: "The trickster knocks on the shop door thousands of times, each time with a fake name, and then runs away." },
                { v: { tag: { sv: 'half-open: 28,412' }, send: [{ f: 'sv', t: 'atk', text: 'SYN-ACK ... waiting', c: 'purple' }] }, a: "For each SYN the server allocates state and replies with a SYN-ACK, then waits for a final ACK that never arrives, leaving half-open connections in its backlog.", s: "Each time, the server opens the door and says 'hello?' and waits, but nobody is there. It keeps waiting for every single knock." },
                { v: { show: ['usr'], x: ['sv'], banner: 'Backlog full', send: [{ f: 'usr', t: 'sv', text: 'SYN (real)', simple: 'Real customer knocks', c: 'cyan', drop: true }] }, a: "The backlog queue fills, and legitimate clients can no longer complete the handshake. Availability, the A in the CIA triad, has been lost.", s: "Soon the waiting room is full of ghosts, and the real customer cannot get in." },
                { v: { unx: ['sv'], tag: { sv: 'SYN cookies ✓' }, glow: ['sv'], banner: 'Defence: SYN cookies', send: [{ f: 'usr', t: 'sv', text: 'SYN (real)', simple: 'Real customer knocks', c: 'cyan' }, { f: 'sv', t: 'usr', text: 'SYN-ACK (cookie)', simple: 'Hello! (sealed note)', c: 'green' }] }, a: "Mitigations include SYN cookies, which encode state in the sequence number so no memory is held until the final ACK arrives, together with rate limiting and upstream filtering.", s: "The server stops writing names in its notebook until a visitor proves they are real by answering back. The ghosts are simply ignored." }
            ],
            check: { q: "Which defence avoids allocating memory for half-open connections?", o: ["SYN cookies", "DHCP snooping", "Port mirroring", "Network address translation"], a: 0, why: "SYN cookies encode connection state in the SYN-ACK sequence number, so nothing is stored until the ACK returns.",
                easy: { q: "A shop that writes a visitor's name down only after the visitor proves they are real is using the idea behind...", o: ["SYN cookies", "A bigger notebook", "A thicker door", "A louder bell"], a: 0, why: "SYN cookies wait for proof before spending any memory." } },
            ex: [
                { a: "The command 'netstat -an' showing thousands of connections in the SYN_RECV state is the classic indicator of a SYN flood in progress.", s: "A shop owner who sees a thousand people standing at the door, none of them coming in, knows something is wrong." },
                { a: "Distributed attacks use botnets, so effective defence usually combines on-host SYN cookies with network-level scrubbing services that absorb the flood.", s: "When thousands of tricksters attack at once, one shop cannot cope alone. A big security company stands outside and turns the fakes away." }
            ]
        }
    ]
},

/* ---------------------------------------------------------- 6. ARP & security */
{
    id: 'security', icon: '🛡️', title: 'ARP Spoofing, Firewalls and Defence in Depth', topic: 'Security', level: 'Intermediate', minutes: 8,
    summary: 'How ARP maps IP to MAC addresses, how attackers abuse its lack of authentication, and how layered controls defend a network.',
    scenes: [
        {
            id: 'arp', title: 'ARP: from IP address to MAC address', type: 'net',
            visual: {
                nodes: [
                    { id: 'a', x: 100, y: 200, icon: '🖥️', label: 'PC1 .10', simple: 'Laptop 10' },
                    { id: 'sw', x: 320, y: 200, icon: '🔀', label: 'Switch', simple: 'Hallway' },
                    { id: 'b', x: 540, y: 200, icon: '🖥️', label: 'PC2 .20', simple: 'Laptop 20' }
                ],
                links: [['a', 'sw'], ['sw', 'b']]
            },
            beats: [
                { v: { show: ['a', 'sw', 'b'], banner: 'IP address known, MAC unknown' }, a: "On a local Ethernet segment, frames are delivered using MAC addresses, but applications know only IP addresses. A mapping between the two is required.", s: "Inside one building, delivery uses a machine's fixed name tag, the MAC address. But you only know its street number, the IP address." },
                { v: { banner: 'ARP request (broadcast)', send: [{ f: 'a', t: 'sw', text: 'Who has 192.168.1.20?', simple: 'Who is number 20?', c: 'cyan' }, { f: 'sw', t: 'b', text: 'broadcast', simple: 'shouted to everyone', c: 'cyan' }] }, a: "The Address Resolution Protocol resolves this by broadcasting an ARP request, asking which host owns the target IP address.", s: "The laptop shouts down the hallway: 'Who is number 20?'" },
                { v: { banner: 'ARP reply (unicast)', tag: { a: 'cache: .20 = bb:22' }, send: [{ f: 'b', t: 'sw', text: '.20 is at bb:bb:22', simple: 'That is me, tag bb:22', c: 'green' }, { f: 'sw', t: 'a', text: 'unicast reply', simple: 'answer delivered', c: 'green' }] }, a: "The owner answers with a unicast ARP reply containing its MAC address, which the requester stores in its ARP cache.", s: "Number 20 answers: 'That is me, and here is my name tag.' The laptop notes it down." },
                { v: { banner: 'No authentication in ARP', glow: ['a'], tag: { sw: 'trusts everyone' } }, a: "Crucially, ARP has no authentication. Hosts accept replies, even unsolicited ones, without verifying them.", s: "But nobody checks ID. Anyone can answer and be believed. That weakness is the problem." }
            ],
            check: { q: "What does ARP resolve?", o: ["An IP address to a MAC address", "A hostname to an IP address", "A MAC address to a port number", "An IP address to a domain name"], a: 0, why: "ARP maps an IPv4 address to the MAC address needed to deliver a frame on the local network.",
                easy: { q: "When the laptop shouts 'Who is number 20?', what is it trying to find out?", o: ["The name tag (MAC) of that device", "The weather", "The price of data", "The colour of the cable"], a: 0, why: "It knows the street number (IP) and wants the name tag (MAC)." } },
            ex: [
                { a: "Typing 'arp -a' lists the ARP cache, showing each IP address with its learned MAC address and whether it is dynamic or static.", s: "It is the laptop's notebook of who lives at which number and what their name tag looks like." },
                { a: "Entries age out after a few minutes, so a host periodically re-issues ARP requests for active destinations.", s: "The notebook is erased every few minutes, so the laptop asks again now and then in case someone moved." }
            ]
        },
        {
            id: 'spoof', title: 'ARP spoofing: the man in the middle', type: 'net',
            visual: {
                nodes: [
                    { id: 'v', x: 90, y: 230, icon: '🖥️', label: 'Victim', simple: 'Victim laptop' },
                    { id: 'gw', x: 550, y: 230, icon: '🌐', label: 'Gateway', simple: 'Exit door' },
                    { id: 'atk', x: 320, y: 60, icon: '😈', label: 'Attacker', simple: 'Trickster' }
                ],
                links: [['v', 'gw'], ['atk', 'v'], ['atk', 'gw']]
            },
            beats: [
                { v: { show: ['v', 'gw'], banner: 'Normal operation', send: [{ f: 'v', t: 'gw', text: 'traffic to internet', simple: 'mail for the outside', c: 'cyan' }] }, a: "Normally, the victim's traffic destined for the internet is sent to the default gateway's MAC address.", s: "Normally the laptop hands its outgoing mail to the exit door, the router." },
                { v: { show: ['atk'], banner: 'Forged ARP replies', send: [{ f: 'atk', t: 'v', text: 'Gateway is at ATK-MAC', simple: 'I am the exit door!', c: 'red' }], tag: { v: 'cache: gw = ATK' } }, a: "In ARP spoofing, the attacker sends forged ARP replies that map the gateway's IP address to the attacker's own MAC address.", s: "The trickster tells the laptop: 'I am the exit door now.' The laptop believes it." },
                { v: { banner: 'Man-in-the-middle', send: [{ f: 'v', t: 'atk', text: 'victim traffic', simple: 'victim mail', c: 'red' }, { f: 'atk', t: 'gw', text: 'forwarded copy', simple: 'passed on', c: 'red' }] }, a: "The victim now sends its frames to the attacker, who inspects or modifies them and forwards them to the real gateway, a man-in-the-middle position.", s: "The mail goes through the trickster, who reads it and passes it on, so everything seems normal." },
                { v: { unx: [], tag: { gw: 'DAI ✓ + TLS', v: 'cache: gw = real' }, glow: ['gw'], banner: 'Defences', send: [{ f: 'atk', t: 'v', text: 'forged ARP blocked', simple: 'fake blocked', c: 'red', drop: true }] }, a: "Defences include Dynamic ARP Inspection on managed switches, static ARP entries for critical hosts, and end-to-end encryption such as TLS, so intercepted data is unreadable.", s: "The building manager checks name tags against a trusted list, called DAI. Important mail is also sealed in a locked box, which is encryption, so even a spy cannot read it." }
            ],
            check: { q: "Which attack maps the attacker's MAC address to the gateway's IP address?", o: ["ARP spoofing", "SYN flood", "DNS amplification", "Ping of death"], a: 0, why: "ARP spoofing poisons ARP caches so traffic is redirected through the attacker.",
                easy: { q: "A trickster who pretends to be the exit door so that all mail goes through them is doing...", o: ["ARP spoofing", "A power cut", "A software update", "A firewall check"], a: 0, why: "Pretending to be the gateway on the local network is ARP spoofing." } },
            ex: [
                { a: "Signs of ARP spoofing include two different IP addresses showing the same MAC address in 'arp -a', and a traceroute revealing an unexpected first hop.", s: "You can spot it when two different street numbers suddenly show the same name tag, or when your mail takes an extra stop it never used to." },
                { a: "HTTPS with HSTS limits the damage because an attacker cannot present a valid certificate for the target website.", s: "Even if the spy gets your mail, it is in a locked box he cannot open, and the browser refuses boxes that are not properly sealed." }
            ]
        },
        {
            id: 'firewall', title: 'Firewalls and defence in depth', type: 'net',
            visual: {
                nodes: [
                    { id: 'net', x: 80, y: 200, icon: '☁️', label: 'Internet', simple: 'Outside world' },
                    { id: 'fw', x: 290, y: 200, icon: '🧱', label: 'Firewall', simple: 'Security guard' },
                    { id: 'web', x: 540, y: 95, icon: '🗄️', label: 'Web :443', simple: 'Shop door 443' },
                    { id: 'old', x: 540, y: 310, icon: '🖥️', label: 'Telnet :23', simple: 'Old door 23' }
                ],
                links: [['net', 'fw'], ['fw', 'web'], ['fw', 'old']]
            },
            beats: [
                { v: { show: ['net', 'fw', 'web', 'old'], banner: 'Rule-based filtering', glow: ['fw'] }, a: "A firewall enforces policy by permitting or denying traffic according to rules based on addresses, protocols and port numbers.", s: "A firewall is a security guard at the building door, with a list of who and what may come in." },
                { v: { banner: 'ALLOW tcp/443', send: [{ f: 'net', t: 'fw', text: 'TCP 443 HTTPS', c: 'green' }, { f: 'fw', t: 'web', text: 'allowed', c: 'green' }] }, a: "Inbound TCP port 443 is explicitly allowed, so legitimate HTTPS requests reach the web server.", s: "Visitors who want the website, door 443, are on the list, so they go straight in." },
                { v: { banner: 'DENY tcp/23 (default deny)', send: [{ f: 'net', t: 'fw', text: 'TCP 23 Telnet', c: 'red' }, { f: 'fw', t: 'old', text: 'blocked', c: 'red', drop: true }], x: ['old'] }, a: "Telnet on port 23 is not permitted by any rule, so the stateful firewall drops it under the default-deny principle.", s: "Someone asking for door 23 is not on the list, so the guard says no. If it is not allowed, it is denied." },
                { v: { unx: ['old'], tag: { fw: 'logs + alerts', web: 'patched', old: 'disabled' }, banner: 'Defence in depth', glow: ['net', 'fw', 'web', 'old'] }, a: "Layered controls, including patching, least privilege, encryption and monitoring, make up defence in depth, because no single control is perfect.", s: "One guard is not enough. Locks, cameras and visitor logs working together make a building much safer." }
            ],
            check: { q: "Which principle states that traffic is blocked unless a rule explicitly allows it?", o: ["Default deny", "Default allow", "Least latency", "Round robin"], a: 0, why: "Default deny (implicit deny) blocks everything that is not specifically permitted.",
                easy: { q: "A guard who only lets in people whose names are on the list is following which rule?", o: ["Default deny", "Default allow", "Free entry for all", "Random entry"], a: 0, why: "Only letting in what is on the list is default deny." } },
            ex: [
                { a: "A typical web server policy allows inbound TCP 80 and 443 from anywhere, SSH on port 22 only from an administrator's IP address, and denies everything else.", s: "Everyone may enter the shop doors. Only the manager may use the staff door. All other doors stay locked." },
                { a: "A stateful firewall tracks connection state, so return traffic for an outbound session is allowed automatically, whereas unsolicited inbound packets are dropped.", s: "If you phone someone, their reply is let through because the guard saw you start the call. A stranger calling from outside is turned away." }
            ]
        }
    ]
}

];
