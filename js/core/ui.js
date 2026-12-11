/* Shared UI: glossary tooltips, toast, topbar, reveals, start affordance.
   Glossary rule: abbreviations expand FIRST, then explain in one plain line. */
import { audio } from "./audio.js";

const GLOSSARY = {
  /* --- method --- */
  enumeration: [
    "Enumeration",
    "Carefully listing what a target exposes — one clue at a time.",
  ],
  methodology: [
    "Methodology",
    "A fixed order of work, so you never skip a clue or guess.",
  ],
  scope: [
    "Scope",
    "The written list of systems you may test. Outside it = hands off.",
  ],
  osint: [
    "OSINT — Open-Source Intelligence",
    "Conclusions drawn only from public material.",
  ],
  minimization: [
    "Data minimization",
    "Collect the smallest amount that proves the point, then stop.",
  ],
  passive: [
    "Passive",
    "Gathering info without touching the target. They can\u2019t see you.",
  ],
  active: [
    "Active",
    "Touching the target directly. Every packet can be logged.",
  ],
  probe: ["Probe", "A small test packet sent to see how a system reacts."],
  metadata: [
    "Metadata",
    "Data about data: names, shapes, counts and dates — not the content itself.",
  ],
  banner: [
    "Service banner",
    "The name and version a service announces. Your next search term.",
  ],
  marker: [
    "Marker file",
    "A tiny, harmless file you upload to prove write access — never a payload.",
  ],
  oob: [
    "OOB — Out-Of-Band management",
    "A separate channel that works even when the machine\u2019s own OS is down.",
  ],

  /* --- network basics --- */
  ip: ["IP — Internet Protocol", "The address a packet is sent to."],
  tcp: [
    "TCP — Transmission Control Protocol",
    "A connection-based transport. It confirms delivery.",
  ],
  udp: [
    "UDP — User Datagram Protocol",
    "A fire-and-forget transport. One small packet out, one back.",
  ],
  port: [
    "Port",
    "A numbered door where a service listens. 623 = IPMI, 1521 = Oracle TNS.",
  ],
  firewall: [
    "Firewall",
    "A gate that decides which packets pass, get refused, or vanish.",
  ],
  filtered: [
    "Filtered",
    "A firewall silently eats your packet. No reply at all.",
  ],
  gateway: [
    "Gateway",
    "The edge device between the internet and the internal network.",
  ],
  vlan: [
    "VLAN — Virtual LAN",
    "A logical network split. Management interfaces belong on their own VLAN.",
  ],
  rfc1918: [
    "Private IP (RFC 1918)",
    "10.x, 172.16–31.x, 192.168.x — internal-only addresses.",
  ],
  cleartext: ["Cleartext", "Unencrypted. Readable by anyone on the path."],
  tls: [
    "TLS — Transport Layer Security",
    "The encryption layer behind HTTPS, IMAPS and TDS.",
  ],
  ntlm: [
    "NTLM — NT LAN Manager",
    "A Windows authentication scheme. Its challenge blob leaks host and domain names.",
  ],
  san: [
    "SAN — Subject Alternative Name",
    "The list of names a TLS certificate is valid for.",
  ],
  hmac: [
    "HMAC — Hash-based Message Authentication Code",
    "A keyed hash proving a message came from someone holding the key.",
  ],
  sha1: [
    "SHA-1 — Secure Hash Algorithm 1",
    "An old hash function. Fast to compute, which makes it fast to crack.",
  ],

  /* --- IPMI --- */
  ipmi: [
    "IPMI — Intelligent Platform Management Interface",
    "Talks to the management chip inside a server. UDP 623, and it answers when the OS is off.",
  ],
  bmc: [
    "BMC — Baseboard Management Controller",
    "A whole second computer soldered to the motherboard: own CPU, own firmware, own network port.",
  ],
  rmcp: [
    "RMCP — Remote Management Control Protocol",
    "The UDP envelope IPMI rides in. Port 623.",
  ],
  rakp: [
    "RAKP — RMCP+ Authenticated Key-exchange Protocol",
    "The IPMI 2.0 handshake. Its second message leaks a password hash before you prove anything.",
  ],
  cve20134786: [
    "CVE-2013-4786",
    "The IPMI 2.0 RAKP design flaw: the BMC hands over an offline-crackable hash to any requester.",
  ],
  cipherzero: [
    "Cipher suite 0",
    "An IPMI mode with no authentication, no integrity and no encryption. If enabled, no password is needed at all.",
  ],
  ciphersuite: [
    "Cipher suite",
    "A numbered recipe for IPMI authentication, integrity and encryption. Suites 3 and 17 are the usual safe ones.",
  ],
  ipmitool: [
    "ipmitool",
    "The standard IPMI command-line client. -I lanplus for IPMI 2.0, -E to read the password from the environment.",
  ],
  sol: [
    "SOL — Serial Over LAN",
    "A console on the server\u2019s serial port, delivered over the network by the BMC. Full OS access.",
  ],
  sel: [
    "SEL — System Event Log",
    "The BMC\u2019s own diary: boots, shutdowns, sensor alarms and login audits, kept even when the host is off.",
  ],
  sensor: [
    "Sensor reading",
    "Temperature, fan speed and voltage reported by the BMC. A dead CPU reads nothing; the BMC still reports its own.",
  ],
  chassis: [
    "Chassis control",
    "Power on, off, cycle and reset through the BMC. Destructive — never part of enumeration.",
  ],
  virtualmedia: [
    "Virtual media",
    "Mounting an ISO over the network as if it were a physical drive. A boot-level takeover path.",
  ],
  idrac: [
    "iDRAC — integrated Dell Remote Access Controller",
    "Dell\u2019s brand name for its BMC. Default root / calvin.",
  ],
  ilo: [
    "iLO — Integrated Lights-Out",
    "HPE\u2019s BMC brand. Ships with an Administrator account and a blank or tag-printed password.",
  ],
  xcc: [
    "XCC — XClarity Controller",
    "Lenovo\u2019s BMC brand. Older IBM units used USERID / PASSW0RD.",
  ],
  supermicro: [
    "Supermicro IPMI",
    "A very common BMC implementation. Older firmware shipped ADMIN / ADMIN.",
  ],
  hashcat7300: [
    "hashcat -m 7300",
    "Hashcat mode for IPMI2 RAKP HMAC-SHA1. Cracking happens offline, with zero packets to the target.",
  ],
  dumphashes: [
    "ipmi_dumphashes",
    "A Metasploit scanner that requests a session and keeps the hash the BMC sends back. Auth never completes.",
  ],
  lanplus: [
    "-I lanplus",
    "The ipmitool interface for IPMI 2.0 (RMCP+). Plain -I lan is the older, weaker 1.5 path.",
  ],
  envpass: [
    "-E",
    "Reads the IPMI password from the IPMI_PASSWORD environment variable so it never appears in your shell history.",
  ],

  /* --- DNS --- */
  dns: [
    "DNS — Domain Name System",
    "The internet\u2019s phone book: it turns names into addresses. Port 53.",
  ],
  resolver: [
    "Resolver",
    "The DNS server you ask. It does the walking so you don\u2019t have to.",
  ],
  ns: ["NS — Name Server record", "Delegates a zone to a server."],
  registry: [
    "Registry",
    "The official database of who owns a domain. whois reads it.",
  ],
  zone: [
    "Zone",
    "The whole file of records for a domain, held on its name servers.",
  ],
  soa: [
    "SOA — Start of Authority",
    "The zone\u2019s header: primary server, contact, serial and timers.",
  ],
  mx: [
    "MX — Mail Exchanger record",
    "Name → mail server, with a priority number. Lower wins.",
  ],
  txt: [
    "TXT — Text record",
    "Free text on a domain: mail policy, ownership tokens, service proofs.",
  ],
  cname: [
    "CNAME — Canonical Name",
    "An alias: this name points at another name, not an IP.",
  ],
  srv: ["SRV — Service record", "Names the host and port of a service."],
  axfr: [
    "AXFR — Full Zone Transfer",
    "Copies every record in a zone. Must be restricted.",
  ],
  ct: [
    "CT — Certificate Transparency",
    "Public logs of every TLS certificate issued.",
  ],
  ttl: ["TTL — Time To Live", "How long an answer may be cached."],
  subdomain: ["Subdomain", "A branch of a domain, like dev.acme-corp.example."],
  whois: [
    "whois",
    "A public registry lookup: who owns a domain and where it points.",
  ],
  dig: [
    "dig — Domain Information Groper",
    "Ask DNS a direct question and print the raw answer.",
  ],
  chaos: [
    "CHAOS class",
    "A legacy DNS query class used for server metadata like version.bind.",
  ],
  versionbind: [
    "version.bind",
    "A CHAOS-class TXT name many servers answer with their software version.",
  ],
  nsid: [
    "NSID — Name Server Identifier",
    "An optional identifier a server returns.",
  ],
  recursion: [
    "Recursion",
    "A server resolving names outside its own zones on your behalf.",
  ],
  openresolver: ["Open resolver", "A DNS server that recurses for anyone."],
  dnssec: [
    "DNSSEC — DNS Security Extensions",
    "Signs records so answers can be verified.",
  ],
  nsec: [
    "NSEC — Next Secure record",
    "Proves a name does not exist by naming the next one.",
  ],
  nsec3: [
    "NSEC3",
    "Hashes those names, so walking no longer reveals readable hosts.",
  ],
  zonewalk: [
    "Zone walking",
    "Following NSEC links to list every name in a signed zone.",
  ],
  cachesnoop: [
    "Cache snooping",
    "Querying with +norecurse to see what a server already has cached.",
  ],
  norecurse: ["+norecurse", "Answer only from your own data or cache."],
  brute: [
    "Brute-force search",
    "Trying a wordlist of names or passwords. Loud on the wire — offline cracking is not.",
  ],

  /* --- mail --- */
  smtp: [
    "SMTP — Simple Mail Transfer Protocol",
    "How mail servers hand messages to each other. Port 25.",
  ],
  esmtp: [
    "ESMTP — Extended SMTP",
    "Modern SMTP. EHLO lists the extensions the server supports.",
  ],
  mta: [
    "MTA — Mail Transfer Agent",
    "The server that moves mail between domains.",
  ],
  submission: [
    "Submission (port 587)",
    "The authenticated door for clients sending mail.",
  ],
  smtps: [
    "SMTPS (port 465)",
    "Implicit TLS: encryption starts before any SMTP greeting.",
  ],
  starttls: [
    "STARTTLS",
    "A command that upgrades a plain connection to TLS on the same port.",
  ],
  ehlo: [
    "EHLO — Extended HELO",
    "Your greeting. The reply lists every supported extension.",
  ],
  vrfy: ["VRFY — Verify", "Asks whether a mailbox exists. Usually disabled."],
  expn: [
    "EXPN — Expand",
    "Asks for the members of a mailing list. Usually disabled.",
  ],
  rcpt: [
    "RCPT TO",
    "Names a recipient. Its answer is the reliable user-enumeration signal.",
  ],
  envelope: [
    "Envelope",
    "The MAIL FROM / RCPT TO pair the server actually routes on.",
  ],
  header: [
    "Header",
    "The From:, To: and Subject: lines inside the message. They can say anything.",
  ],
  openrelay: [
    "Open relay",
    "A mail server that forwards mail for anyone to anywhere.",
  ],
  authplain: [
    "AUTH PLAIN / LOGIN",
    "Login mechanisms that send credentials in reversible encoding. Safe only inside TLS.",
  ],
  swaks: [
    "swaks — Swiss Army Knife for SMTP",
    "A scriptable SMTP client. --quit-after stops at a chosen stage.",
  ],
  imap: [
    "IMAP — Internet Message Access Protocol",
    "Reads mail while it stays on the server. Port 143, or 993 with TLS.",
  ],
  imaps: ["IMAPS (port 993)", "IMAP inside implicit TLS."],
  pop3: [
    "POP3 — Post Office Protocol version 3",
    "Downloads mail to one device, usually removing it from the server. Port 110.",
  ],
  pop3s: ["POP3S (port 995)", "POP3 inside implicit TLS."],
  dovecot: ["Dovecot", "A common open-source IMAP and POP3 server."],
  capability: [
    "CAPABILITY",
    "The IMAP command that lists everything the server supports.",
  ],
  capa: ["CAPA", "The POP3 equivalent of CAPABILITY."],
  logindisabled: [
    "LOGINDISABLED",
    "No IMAP login accepted until TLS is started. A good control.",
  ],
  stls: ["STLS", "The POP3 version of STARTTLS."],
  sasl: [
    "SASL — Simple Authentication and Security Layer",
    "A framework of login mechanisms.",
  ],
  retr: [
    "RETR — Retrieve",
    "POP3 command that downloads a whole message. Content, not enumeration.",
  ],
  dele: [
    "DELE — Delete",
    "POP3 command that marks a message for removal on quit.",
  ],
  stat: [
    "STAT",
    "POP3 command returning message count and total size — metadata only.",
  ],
  code220: ["220", "Service ready. The banner arrives with it."],
  code250: ["250", 'Requested action completed. "Yes" in most SMTP answers.'],
  code354: [
    "354",
    "Start mail input. The server wants the body — we never send one.",
  ],
  code502: ["502", "Command not implemented."],
  code550: [
    "550",
    'Mailbox unavailable. "User unknown" means that address does not exist.',
  ],
  code554: [
    "554",
    'Transaction failed. "Relay access denied" is a working control.',
  ],
  spf: [
    "SPF — Sender Policy Framework",
    "A TXT list of servers allowed to send mail as this domain.",
  ],
  dkim: [
    "DKIM — DomainKeys Identified Mail",
    "A signature proving the domain authorised the message.",
  ],
  dmarc: [
    "DMARC — Domain-based Message Authentication, Reporting and Conformance",
    "A TXT policy at _dmarc.<domain>.",
  ],

  /* --- SNMP --- */
  snmp: [
    "SNMP — Simple Network Management Protocol",
    "Asks network devices about themselves. UDP 161; traps go to 162.",
  ],
  mib: [
    "MIB — Management Information Base",
    "The tree of everything a device will answer about.",
  ],
  oid: [
    "OID — Object Identifier",
    "A dotted address inside that tree, like 1.3.6.1.2.1.1.1.0.",
  ],
  agent: ["Agent", "The SNMP service on the device. It listens on UDP 161."],
  community: [
    "Community string",
    "A shared word acting as the password in SNMPv1 and v2c. Sent in cleartext.",
  ],
  v2c: [
    "SNMPv2c",
    "The common version. The community string travels unencrypted.",
  ],
  v3: ["SNMPv3", "Adds real users, authentication and encryption."],
  authpriv: [
    "authPriv",
    "SNMPv3 level: authenticate the user AND encrypt the payload.",
  ],
  getnext: [
    "GETNEXT",
    "Asks for the next OID. Repeating it is how a walk descends the tree.",
  ],
  snmpwalk: [
    "snmpwalk",
    "Repeats GETNEXT to read a whole branch. Hundreds of small queries.",
  ],
  snmpset: [
    "snmpset",
    "The SNMP write command. It changes device state — never enumeration.",
  ],
  trap: [
    "Trap",
    "An unsolicited alert the agent sends to the manager on UDP 162.",
  ],
  onesixtyone: ["onesixtyone", "A fast community-string brute forcer."],
  sysdescr: ["sysDescr", "OID 1.3.6.1.2.1.1.1 — the device description."],
  iftable: ["ifTable", "OID 1.3.6.1.2.1.2.2 — the interface table."],
  iproute: ["ipRouteTable", "OID 1.3.6.1.2.1.4.21 — the routing table."],
  hrswrun: [
    "hrSWRunName",
    "OID 1.3.6.1.2.1.25.4.2.1.2 — names of running processes.",
  ],
  ipadent: [
    "ipAdEntAddr",
    "OID 1.3.6.1.2.1.4.20.1.1 — every IP bound to the device.",
  ],
  tcpconn: [
    "tcpConnLocalPort",
    "OID 1.3.6.1.2.1.6.13.1.3 — listening TCP ports, including hidden ones.",
  ],

  /* --- databases --- */
  mysql: [
    "MySQL",
    "An open-source relational database. Port 3306. MariaDB is a compatible fork.",
  ],
  mariadb: [
    "MariaDB",
    "A community fork of MySQL. Same protocol, mostly the same SQL.",
  ],
  sql: [
    "SQL — Structured Query Language",
    "The language you ask a relational database questions in.",
  ],
  schema: ["Schema", "A named container of tables."],
  table: ["Table", "Rows and columns of one kind of record."],
  row: ["Row", "One record. Reading rows is collection, not enumeration."],
  column: [
    "Column",
    "One field and its type. The shape of the data, not the data.",
  ],
  informationschema: [
    "information_schema",
    "A built-in schema describing every other schema, table and column.",
  ],
  mysqlschema: [
    "mysql schema",
    "The system schema holding accounts, grants and server settings.",
  ],
  handshake: [
    "Handshake greeting",
    "The first packet the server sends: version and a random salt.",
  ],
  salt: [
    "Salt",
    "Random bytes used to scramble a password so it never crosses in cleartext.",
  ],
  authplugin: ["Authentication plugin", "How the server checks a password."],
  cachingsha2: ["caching_sha2_password", "MySQL 8 default. SHA-2 based."],
  nativepassword: [
    "mysql_native_password",
    "The older SHA-1 plugin. Legacy and weaker.",
  ],
  emptypassword: [
    "Empty password",
    "An account that authenticates with no password at all.",
  ],
  grant: ["GRANT", "A permission assigned to an account."],
  privilege: ["Privilege", "What an account is allowed to do."],
  filepriv: [
    "FILE privilege",
    "Lets an account read and write server-side files.",
  ],
  securefilepriv: [
    "secure_file_priv",
    "A directory limit for LOAD_FILE and INTO OUTFILE. Empty means unrestricted.",
  ],
  localinfile: [
    "local_infile",
    "When ON, the client can be asked to upload local files.",
  ],
  loadfile: [
    "LOAD_FILE()",
    "Reads a file from the server filesystem into a query result.",
  ],
  intooutfile: [
    "INTO OUTFILE",
    "Writes query results to a file on the server.",
  ],
  udf: [
    "UDF — User-Defined Function",
    "Custom native code loaded into the server.",
  ],
  datadir: ["datadir", "Where the database keeps its files on disk."],
  sslmode: [
    "--ssl-mode=REQUIRED",
    "Forces the client to refuse an unencrypted MySQL connection.",
  ],
  rowcount: [
    "table_rows",
    "An approximate row count. A number, not the records.",
  ],
  describe: ["DESCRIBE", "Lists a table\u2019s columns and types. Shape only."],
  dba: [
    "DBA — Database Administrator",
    "The person who owns the database. Findings go to them.",
  ],
  mssql: [
    "MSSQL — Microsoft SQL Server",
    "Microsoft\u2019s relational database. Default instance on TCP 1433.",
  ],
  tsql: [
    "T-SQL — Transact-SQL",
    "Microsoft\u2019s dialect of SQL, with stored procedures and system views.",
  ],
  tds: ["TDS — Tabular Data Stream", "The wire protocol SQL Server speaks."],
  prelogin: [
    "Pre-login packet",
    "The first TDS exchange. It reveals version and whether encryption is offered.",
  ],
  sqlbrowser: [
    "SQL Server Browser",
    "A helper on UDP 1434 that tells clients which port each named instance uses.",
  ],
  instance: [
    "Instance",
    "One running copy of a database engine. A host can run several.",
  ],
  namedinstance: [
    "Named instance",
    "An instance with its own name, like SQL01\\ACME_BI. It gets a dynamic TCP port.",
  ],
  dac: [
    "DAC — Dedicated Admin Connection",
    "A reserved admin channel for rescuing a hung server.",
  ],
  sa: ["sa — system administrator", "The built-in SQL Server superuser."],
  mixedmode: [
    "Mixed Mode authentication",
    "Accepts both Windows accounts and SQL logins.",
  ],
  forceencryption: [
    "Force Encryption",
    "A SQL Server setting. Off by default, so only the login packet is protected.",
  ],
  loginpacket: [
    "Login packet",
    "The one TDS message SQL Server encrypts by default.",
  ],
  principal: ["Server principal", "Any login SQL Server knows."],
  sysadmin: [
    "sysadmin",
    "The highest SQL Server role. Members can do anything.",
  ],
  publicrole: ["public role", "The role every login belongs to."],
  impersonate: [
    "IMPERSONATE",
    "A permission letting one login act as another.",
  ],
  linkedserver: [
    "Linked server",
    "A saved connection to another database host.",
  ],
  xpcmdshell: [
    "xp_cmdshell",
    "A stored procedure that runs OS commands. Disabled by default.",
  ],
  oleautomation: [
    "Ole Automation Procedures",
    "Lets T-SQL drive COM objects. Off by default.",
  ],
  clrenabled: [
    "clr enabled",
    "Allows .NET assemblies inside the database. Off by default.",
  ],
  sp_linkedservers: [
    "sp_linkedservers",
    "A stored procedure listing every linked server.",
  ],
  sysdatabases: [
    "sys.databases",
    "A system view listing every database on the instance.",
  ],
  systables: [
    "sys.tables",
    "A system view listing tables inside the current database.",
  ],
  sysprincipals: [
    "sys.server_principals",
    "A system view listing every server-level login.",
  ],
  sysconfigurations: [
    "sys.configurations",
    "A system view of server switches and their values.",
  ],
  sqlcmd: [
    "sqlcmd",
    "Microsoft\u2019s command-line SQL client. -S server, -U user, -Q query, -N encrypt.",
  ],
  impacket: [
    "Impacket",
    "A Python toolkit of protocol clients, including mssqlclient.",
  ],
  oracle: [
    "Oracle Database",
    "A commercial relational database. Its listener answers on TCP 1521.",
  ],
  tns: [
    "TNS — Transparent Network Substrate",
    "Oracle\u2019s connection layer between client and database.",
  ],
  listener: [
    "TNS listener",
    "The process on 1521 that hands connections to an instance. It is NOT the database.",
  ],
  lsnrctl: [
    "lsnrctl — Listener Control",
    "The admin utility for the Oracle listener.",
  ],
  sid: [
    "SID — System Identifier",
    "The name of one Oracle instance, like ORCL or XE.",
  ],
  servicename: ["Service name", "An alias the listener routes on."],
  oraclehome: [
    "ORACLE_HOME",
    "The install directory. Its path leaks the server filesystem layout.",
  ],
  tnscmd: [
    "tnscmd10g",
    "A small tool that speaks raw TNS. version and status need no credentials on an unprotected listener.",
  ],
  odat: [
    "odat — Oracle Database Attacking Tool",
    "A Python toolkit. sidguesser and tnscmd are the enumeration modules.",
  ],
  sqlplus: [
    "SQL*Plus",
    "Oracle\u2019s command-line client. -L makes it fail once instead of re-prompting.",
  ],
  sysdba: ["SYSDBA", "The highest Oracle administrative privilege."],
  scott: [
    "SCOTT",
    'The classic Oracle demo account, default password "tiger". Should be locked or dropped.',
  ],
  dbsnmp: [
    "DBSNMP",
    'The Oracle monitoring account, default password "dbsnmp".',
  ],
  v$view: [
    "v$ views",
    "Dynamic performance views: v$version, v$database, v$instance. Live metadata.",
  ],
  dbausers: [
    "dba_users",
    "A dictionary view of every database account and its ACCOUNT_STATUS.",
  ],
  selectcatalog: [
    "SELECT_CATALOG_ROLE",
    "A role granting read on the whole data dictionary. Too broad for a test account.",
  ],
  ora28000: ["ORA-28000", '"the account is locked" — a control that works.'],
  ora28001: [
    "ORA-28001",
    '"the password has expired" — the account can still connect to set a new password.',
  ],
  utlfile: ["UTL_FILE", "A PL/SQL package that reads and writes OS files."],
  javavm: [
    "JAVAVM",
    "The Java VM inside Oracle. Java stored procedures can reach the OS.",
  ],
  dbmsscheduler: [
    "DBMS_SCHEDULER",
    "Runs jobs, including external executables. Needs CREATE JOB.",
  ],

  /* --- file services --- */
  ftp: [
    "FTP — File Transfer Protocol",
    "Port 21 carries commands; a second connection carries data.",
  ],
  ftps: ["FTPS — FTP over TLS", "The same FTP protocol, encrypted."],
  sftp: [
    "SFTP — SSH File Transfer Protocol",
    "A file subsystem of SSH on port 22.",
  ],
  pasv: ["PASV — Passive mode", "The server opens a high port and waits."],
  vsftpd: ["vsFTPd — very secure FTP daemon", "A common Linux FTP server."],
  stor: ["STOR — Store", "The FTP command that uploads a file."],
  anonymous: ["Anonymous login", "A guest door with no real password."],
  smb: [
    "SMB — Server Message Block",
    "Windows file and printer sharing on port 445.",
  ],
  share: ["Share", "A named folder offered over the network."],
  nullsession: [
    "Null session",
    "A session with an empty username and password.",
  ],
  ipc: [
    "IPC$ — Inter-Process Communication share",
    "Holds named pipes, not files.",
  ],
  signing: [
    "SMB signing",
    'A signature on each message. "Required" is enforced.',
  ],
  acl: ["ACL — Access Control List", "Who may read, write or deny a resource."],
  smbmap: ["smbmap", "Lists shares and the permission you actually hold."],
  rpcclient: [
    "rpcclient",
    "Talks to SMB named pipes to enumerate users and groups.",
  ],
  nfs: [
    "NFS — Network File System",
    "A remote folder that feels local. Port 2049.",
  ],
  rpc: [
    "RPC — Remote Procedure Call",
    "Ask a remote program to run a function.",
  ],
  rpcbind: ["rpcbind / portmapper", "The switchboard on port 111."],
  export: ["Export", "A folder the NFS server offers, plus its allowed hosts."],
  authsys: [
    "AUTH_SYS (formerly AUTH_UNIX)",
    "The client states its UID and GID. The server believes it.",
  ],
  uid: ["UID — User Identifier", "The number Unix uses for a user."],
  rootsquash: [
    "root_squash",
    "Maps a connecting root to an unprivileged user.",
  ],
  norootsquash: [
    "no_root_squash",
    "Lets a connecting root stay root on the share.",
  ],
  readonly: ["Read-only access", "Permission to look, never to change."],

  /* --- cloud, people, tooling --- */
  s3: ["S3 — Simple Storage Service", "Amazon\u2019s object storage."],
  bucket: ["Bucket", "A named storage container in the cloud."],
  saas: [
    "SaaS — Software as a Service",
    "Software the company rents instead of runs.",
  ],
  tenant: ["Tenant", "The company\u2019s own slice of a SaaS platform."],
  provider: [
    "Cloud provider",
    "The company running the platform. Never your target.",
  ],
  listing: [
    "Listing",
    "The index of names. A readable listing is a finding on its own.",
  ],
  dangling: ["Dangling record", "DNS pointing at something deprovisioned."],
  takeover: [
    "Subdomain takeover",
    "A name points at a cloud resource nobody owns.",
  ],
  harvester: [
    "theHarvester",
    "Collects names, emails and hosts from public search sources.",
  ],
  commit: ["Commit", "One saved change in a repository."],
  convention: [
    "Naming convention",
    "The house style for addresses. A pattern, not a proof.",
  ],
  handle: ["Handle", "A public username. Record the handle and the role."],
  breach: [
    "Breach exposure",
    "A past incident where accounts appeared in leaked data.",
  ],
  dump: [
    "Password dump",
    "A stolen credential collection. Downloading one can be a crime.",
  ],
  ad: ["AD — Active Directory", "Windows domain services."],
  dc: [
    "DC — Domain Controller",
    "The server that authenticates a Windows domain.",
  ],
  ldap: [
    "LDAP — Lightweight Directory Access Protocol",
    "The directory query protocol behind AD. Port 389.",
  ],
  nmap: ["nmap — Network Mapper", "The classic port scanner."],
  metasploit: [
    "Metasploit",
    "A framework of scanners and exploits. The auxiliary scanners are the enumeration half.",
  ],
  hashcat: [
    "hashcat",
    "A GPU password cracker. It runs entirely offline against a hash you already hold.",
  ],
  sudo: ["sudo — substitute user do", "Run one command as another user."],
  root: ["root", "The all-powerful Unix account. UID 0."],
  kernel: ["Kernel", "The core of the OS."],
  eol: ["EOL — End Of Life", "Software the maker stopped patching."],
  leastpriv: ["Least privilege", "Give each account only what it needs."],
  foothold: ["Foothold", "Your first working access inside a target."],
  cron: ["cron", "The Unix scheduler."],
  headers: ["Headers", "Hidden ID lines a server sends with every reply."],
};

let tipEl,
  toastEl,
  toastTimer,
  tipPinned = false;

function ensureEls() {
  if (tipEl) return;
  tipEl = document.createElement("div");
  tipEl.id = "tooltip";
  tipEl.role = "tooltip";
  toastEl = document.createElement("div");
  toastEl.id = "toast";
  toastEl.setAttribute("role", "status");
  document.body.append(tipEl, toastEl);
}

export function toast(msg) {
  ensureEls();
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function showTip(target) {
  ensureEls();
  const term = target.dataset.term,
    tip = target.dataset.tip;
  if (term && GLOSSARY[term])
    tipEl.innerHTML = `<strong>${GLOSSARY[term][0]}</strong>${GLOSSARY[term][1]}`;
  else if (tip) tipEl.textContent = tip;
  else return;
  tipEl.classList.add("show");
  const r = target.getBoundingClientRect(),
    t = tipEl.getBoundingClientRect();
  const x = Math.min(
    Math.max(8, r.left + r.width / 2 - t.width / 2),
    innerWidth - t.width - 8,
  );
  let y = r.top - t.height - 10;
  if (y < 68) y = r.bottom + 10;
  tipEl.style.left = x + "px";
  tipEl.style.top = y + "px";
}
function hideTip() {
  if (tipEl) {
    tipEl.classList.remove("show");
    tipPinned = false;
  }
}

export function initTooltips() {
  ensureEls();
  const sel = "[data-term],[data-tip]";
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest(sel);
    if (t) showTip(t);
  });
  document.addEventListener("mouseout", (e) => {
    if (e.target.closest(sel) && !tipPinned) hideTip();
  });
  document.addEventListener("focusin", (e) => {
    const t = e.target.closest(sel);
    if (t) showTip(t);
  });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-term]");
    if (t) {
      e.preventDefault();
      tipPinned = true;
      showTip(t);
    } else if (!e.target.closest("#tooltip")) hideTip();
  });
  addEventListener("scroll", hideTip, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideTip();
  });
}

export function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
}

export function initStartHint(viewport, onStart) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "vp-start";
  btn.className = "vp-start";
  btn.setAttribute("aria-label", "Start the simulation");
  btn.innerHTML = `<span class="vp-start-ring"><svg class="icon"><use href="#i-play"/></svg></span>
    <span class="vp-start-text"><strong>Press play to begin</strong>
    <small>Nothing runs until you start it — look around first.</small></span>`;
  viewport.appendChild(btn);
  btn.addEventListener("click", () => {
    audio.play("click");
    onStart();
  });
  let hidden = false;
  return {
    update(playing, T) {
      const shouldHide = playing || T > 0.05;
      if (shouldHide === hidden) return;
      hidden = shouldHide;
      btn.classList.toggle("gone", hidden);
      btn.tabIndex = hidden ? -1 : 0;
    },
  };
}

export function initTopbar() {
  const soundBtn = document.getElementById("sound-toggle");
  const soundLbl = document.getElementById("sound-label");
  const soundIco = document.getElementById("sound-icon");
  const fsBtn = document.getElementById("fs-toggle");
  const fsIco = document.getElementById("fs-icon");

  const paintSound = () => {
    const on = !audio.muted;
    soundBtn.setAttribute("aria-pressed", on);
    soundLbl.textContent = on ? "Sound on" : "Sound off";
    soundIco.setAttribute("href", on ? "#i-sound" : "#i-mute");
  };
  paintSound();
  soundBtn.addEventListener("click", () => {
    audio.setMuted(!audio.muted);
    paintSound();
    if (!audio.muted) audio.play("click");
  });

  const paintFs = () => {
    const full = !!document.fullscreenElement;
    fsIco.setAttribute("href", full ? "#i-compress" : "#i-expand");
    fsBtn.setAttribute(
      "aria-label",
      full ? "Exit fullscreen" : "Enter fullscreen",
    );
    fsBtn.dataset.tip = full ? "Exit fullscreen" : "Fullscreen";
  };
  fsBtn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      toast("Fullscreen is blocked in this browser.");
    }
  });
  document.addEventListener("fullscreenchange", paintFs);

  document
    .getElementById("sb-open")
    .addEventListener("click", () => document.body.classList.add("nav-open"));
  document
    .getElementById("scrim")
    .addEventListener("click", () =>
      document.body.classList.remove("nav-open"),
    );
  document.addEventListener("pointerdown", () => audio.unlock(), {
    once: true,
  });
}
