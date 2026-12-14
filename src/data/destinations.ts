export type Destination = {
  slug: string; code: string; name: string; toward: string;
  airports: { city: string; code: string }[];
  introduction: string; preparation: string;
};

export const destinations: Destination[] = [
  {
    slug: "france", code: "FR", name: "France", toward: "la France",
    airports: [{city:"Paris Charles-de-Gaulle",code:"CDG"},{city:"Paris Orly",code:"ORY"},{city:"Lyon",code:"LYS"},{city:"Marseille",code:"MRS"},{city:"Nice",code:"NCE"},{city:"Toulouse",code:"TLS"},{city:"Bordeaux",code:"BOD"},{city:"Nantes",code:"NTE"}],
    introduction: "Vous souhaitez faire parvenir un bagage à vos proches en France depuis Médine ? Choisissez l’aéroport d’arrivée le plus pratique pour votre destinataire, puis comparez les départs et les capacités disponibles.",
    preparation: "Pour Paris, distinguez bien Charles-de-Gaulle et Orly lors de la réservation. Pour une autre région, vérifiez l’aéroport proposé et les modalités de récupération avant de réserver."
  },
  {
    slug: "belgique", code: "BE", name: "Belgique", toward: "la Belgique",
    airports: [{city:"Bruxelles",code:"BRU"},{city:"Charleroi",code:"CRL"}],
    introduction: "Organisez un envoi de bagages depuis Médine vers la Belgique. Consultez les trajets qui correspondent à votre date et au poids que vous souhaitez transmettre.",
    preparation: "Bruxelles et Charleroi sont deux aéroports distincts. Vérifiez lequel convient à votre destinataire et assurez-vous qu’il pourra être présent au rendez-vous indiqué."
  },
  {
    slug: "maroc", code: "MA", name: "Maroc", toward: "le Maroc",
    airports: [{city:"Casablanca",code:"CMN"},{city:"Marrakech",code:"RAK"},{city:"Rabat",code:"RBA"},{city:"Tanger",code:"TNG"},{city:"Fès",code:"FEZ"}],
    introduction: "Retrouvez les possibilités d’envoi de bagages de Médine vers le Maroc. Sélectionnez votre ville de destination et les kilos dont vous avez besoin pour préparer la remise de votre colis.",
    preparation: "Choisissez un aéroport accessible à votre destinataire, notamment Casablanca, Marrakech ou les autres villes proposées selon les départs. Déclarez précisément le contenu avant la remise."
  },
  {
    slug: "algerie", code: "DZ", name: "Algérie", toward: "l’Algérie",
    airports: [{city:"Alger",code:"ALG"},{city:"Oran",code:"ORN"},{city:"Constantine",code:"CZL"}],
    introduction: "Envoyez vos bagages depuis Médine vers l’Algérie en sélectionnant un départ disponible. Les tarifs et kilos restants sont affichés sur chaque offre publiée.",
    preparation: "Vérifiez si Alger, Oran ou Constantine correspond au point de récupération souhaité. Communiquez au destinataire les consignes et le bon de retrait associé à son colis."
  },
  {
    slug: "egypte", code: "EG", name: "Égypte", toward: "l’Égypte",
    airports: [{city:"Le Caire",code:"CAI"},{city:"Alexandrie",code:"HBE"}],
    introduction: "Préparez votre envoi de bagages de Médine vers l’Égypte. Les départs publiés permettent de choisir le trajet et le poids adapté à votre envoi.",
    preparation: "Le Caire et Alexandrie correspondent à des points d’arrivée différents. Choisissez le trajet en tenant compte du lieu où votre destinataire pourra récupérer le bagage."
  }
];
