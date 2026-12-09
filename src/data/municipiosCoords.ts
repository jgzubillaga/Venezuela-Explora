/**
 * Coordenadas geográficas WGS84 (latitud, longitud) de las capitales de los 335 municipios
 * de Venezuela (+ Territorio Insular Miranda). Derivadas de registros abiertos OpenStreetMap/HOTOSM
 * y cartografía oficial IGVSB para georreferenciar cada capital municipal en el mapa interactivo.
 */

export interface CoordenadaMunicipal {
  lat: number;
  lng: number;
}

export const MUNICIPIOS_COORDENADAS: Record<string, CoordenadaMunicipal> = {
  "dc-libertador": {
    "lat": 10.494,
    "lng": -66.913
  },
  "am-atures": {
    "lat": 5.6621,
    "lng": -67.6091
  },
  "am-alto-orinoco": {
    "lat": 3.1722,
    "lng": -65.5386
  },
  "am-atabapo": {
    "lat": 4.0517,
    "lng": -67.7011
  },
  "am-autana": {
    "lat": 5.0663,
    "lng": -67.811
  },
  "am-manapiare": {
    "lat": 5.3132,
    "lng": -66.0498
  },
  "am-maroa": {
    "lat": 2.7251,
    "lng": -67.5619
  },
  "am-rio-negro": {
    "lat": 1.919,
    "lng": -67.0575
  },
  "an-simon-bolivar": {
    "lat": 10.1395,
    "lng": -64.6842
  },
  "an-anaco": {
    "lat": 9.428,
    "lng": -64.4707
  },
  "an-aragua": {
    "lat": 9.4813,
    "lng": -64.8784
  },
  "an-urbaneja": {
    "lat": 10.1896,
    "lng": -64.6915
  },
  "an-penalver": {
    "lat": 10.0575,
    "lng": -65.0436
  },
  "an-carvajal": {
    "lat": 9.9006,
    "lng": -65.6611
  },
  "an-miranda": {
    "lat": 8.8414,
    "lng": -64.7236
  },
  "an-guanta": {
    "lat": 10.2364,
    "lng": -64.5961
  },
  "an-independencia": {
    "lat": 8.3572,
    "lng": -63.5889
  },
  "an-monagas": {
    "lat": 8.0447,
    "lng": -64.9012
  },
  "an-sotillo": {
    "lat": 10.2109,
    "lng": -64.6342
  },
  "an-cajigal": {
    "lat": 9.5785,
    "lng": -65.635
  },
  "an-libertad": {
    "lat": 9.7399,
    "lng": -64.5516
  },
  "an-bruzual": {
    "lat": 9.9328,
    "lng": -65.167
  },
  "an-freites": {
    "lat": 9.3081,
    "lng": -64.3718
  },
  "an-piritu": {
    "lat": 10.0406,
    "lng": -65.0296
  },
  "an-guanipa": {
    "lat": 8.8934,
    "lng": -64.1604
  },
  "an-capistrano": {
    "lat": 10.1267,
    "lng": -65.4205
  },
  "an-santa-ana": {
    "lat": 9.3077,
    "lng": -64.6437
  },
  "an-simon-rodriguez": {
    "lat": 8.8904,
    "lng": -64.2537
  },
  "an-mcgregor": {
    "lat": 9.144,
    "lng": -64.8833
  },
  "ap-san-fernando": {
    "lat": 7.8841,
    "lng": -67.4753
  },
  "ap-achaguas": {
    "lat": 7.6629,
    "lng": -68.2606
  },
  "ap-biruaca": {
    "lat": 7.8509,
    "lng": -67.5111
  },
  "ap-munoz": {
    "lat": 7.7968,
    "lng": -69.318
  },
  "ap-paez": {
    "lat": 7.2405,
    "lng": -70.7309
  },
  "ap-pedro-camejo": {
    "lat": 7.6473,
    "lng": -67.6058
  },
  "ap-romulo-gallegos": {
    "lat": 7.0609,
    "lng": -69.5032
  },
  "ar-girardot": {
    "lat": 10.2514,
    "lng": -67.5916
  },
  "ar-bolivar": {
    "lat": 10.2117,
    "lng": -67.4031
  },
  "ar-camatagua": {
    "lat": 9.8107,
    "lng": -66.8931
  },
  "ar-linares-alcantara": {
    "lat": 10.208,
    "lng": -67.5431
  },
  "ar-lamas": {
    "lat": 10.1896,
    "lng": -67.4921
  },
  "ar-ribas": {
    "lat": 10.2282,
    "lng": -67.3226
  },
  "ar-revenga": {
    "lat": 10.2385,
    "lng": -67.2705
  },
  "ar-libertador": {
    "lat": 10.1667,
    "lng": -67.5577
  },
  "ar-mario-briceño": {
    "lat": 10.3056,
    "lng": -67.6303
  },
  "ar-san-casimiro": {
    "lat": 10.0014,
    "lng": -67.0119
  },
  "ar-san-sebastian": {
    "lat": 9.9263,
    "lng": -67.2445
  },
  "ar-santiago-marino": {
    "lat": 10.2273,
    "lng": -67.5301
  },
  "ar-santos-michelena": {
    "lat": 10.2531,
    "lng": -67.1527
  },
  "ar-sucre": {
    "lat": 10.1721,
    "lng": -67.4593
  },
  "ar-tovar": {
    "lat": 10.4202,
    "lng": -67.241
  },
  "ar-urdaneta": {
    "lat": 9.402,
    "lng": -66.6411
  },
  "ar-zamora": {
    "lat": 10.04,
    "lng": -67.4983
  },
  "ar-costa-de-oro": {
    "lat": 10.4861,
    "lng": -67.7724
  },
  "ba-barinas": {
    "lat": 8.6214,
    "lng": -70.2167
  },
  "ba-alberto-arvelo": {
    "lat": 8.7482,
    "lng": -69.92
  },
  "ba-andres-eloy-blanco": {
    "lat": 7.4694,
    "lng": -71.2156
  },
  "ba-antonio-jose-de-sucre": {
    "lat": 8.2293,
    "lng": -70.8144
  },
  "ba-arismendi": {
    "lat": 8.4807,
    "lng": -68.3726
  },
  "ba-bolivar": {
    "lat": 8.7568,
    "lng": -70.4095
  },
  "ba-cruz-paredes": {
    "lat": 8.7686,
    "lng": -70.1097
  },
  "ba-ezequiel-zamora": {
    "lat": 7.8042,
    "lng": -71.1667
  },
  "ba-obispos": {
    "lat": 8.5875,
    "lng": -70.0872
  },
  "ba-pedraza": {
    "lat": 8.3753,
    "lng": -70.6009
  },
  "ba-rojas": {
    "lat": 8.3272,
    "lng": -69.6276
  },
  "ba-sosa": {
    "lat": 8.0936,
    "lng": -69.2132
  },
  "bo-caroni": {
    "lat": 8.3036,
    "lng": -62.722
  },
  "bo-angostura-orinoco": {
    "lat": 8.0893,
    "lng": -63.5537
  },
  "bo-cedeno": {
    "lat": 7.6199,
    "lng": -66.1535
  },
  "bo-el-callao": {
    "lat": 7.3458,
    "lng": -61.8299
  },
  "bo-gran-sabana": {
    "lat": 4.5768,
    "lng": -61.1211
  },
  "bo-padre-pedro-chien": {
    "lat": 7.8398,
    "lng": -62.0065
  },
  "bo-piar": {
    "lat": 8.0037,
    "lng": -62.3882
  },
  "bo-bolivariano-angostura": {
    "lat": 7.4501,
    "lng": -63.2914
  },
  "bo-roscio": {
    "lat": 7.4943,
    "lng": -61.9038
  },
  "bo-sifontes": {
    "lat": 7.3005,
    "lng": -61.5002
  },
  "bo-sucre": {
    "lat": 7.4132,
    "lng": -65.1762
  },
  "ca-valencia": {
    "lat": 10.1652,
    "lng": -68.0046
  },
  "ca-bejuma": {
    "lat": 10.1697,
    "lng": -68.2604
  },
  "ca-carlos-arvelo": {
    "lat": 10.0814,
    "lng": -67.7855
  },
  "ca-diego-ibarra": {
    "lat": 10.2915,
    "lng": -67.7145
  },
  "ca-guacara": {
    "lat": 10.2266,
    "lng": -67.8806
  },
  "ca-juan-jose-mora": {
    "lat": 10.4872,
    "lng": -68.2018
  },
  "ca-libertador": {
    "lat": 10.1189,
    "lng": -68.0824
  },
  "ca-los-guayos": {
    "lat": 10.1716,
    "lng": -67.9208
  },
  "ca-miranda": {
    "lat": 10.1527,
    "lng": -68.3938
  },
  "ca-montalban": {
    "lat": 10.2104,
    "lng": -68.3251
  },
  "ca-naguanagua": {
    "lat": 10.266,
    "lng": -68.0154
  },
  "ca-puerto-cabello": {
    "lat": 10.4709,
    "lng": -68.0187
  },
  "ca-san-diego": {
    "lat": 10.2169,
    "lng": -67.963
  },
  "ca-san-joaquin": {
    "lat": 10.2603,
    "lng": -67.7993
  },
  "co-ezequiel-zamora": {
    "lat": 9.6616,
    "lng": -68.584
  },
  "co-anzoategui": {
    "lat": 9.5392,
    "lng": -68.8811
  },
  "co-girardot": {
    "lat": 8.7839,
    "lng": -68.4776
  },
  "co-lima-blanco": {
    "lat": 9.83,
    "lng": -68.4369
  },
  "co-pao": {
    "lat": 9.223,
    "lng": -68.2339
  },
  "co-ricaurte": {
    "lat": 9.5026,
    "lng": -68.747
  },
  "co-romulo-gallegos": {
    "lat": 9.5392,
    "lng": -68.6304
  },
  "co-tinaco": {
    "lat": 9.6967,
    "lng": -68.4372
  },
  "co-tinaquillo": {
    "lat": 9.9166,
    "lng": -68.3094
  },
  "da-tucupita": {
    "lat": 9.062,
    "lng": -62.0492
  },
  "da-antonio-diaz": {
    "lat": 8.5805,
    "lng": -60.9979
  },
  "da-casacoima": {
    "lat": 8.3929,
    "lng": -62.4544
  },
  "da-pedernales": {
    "lat": 9.8832,
    "lng": -62.305
  },
  "fa-miranda": {
    "lat": 11.4124,
    "lng": -69.6665
  },
  "fa-carirubana": {
    "lat": 11.6947,
    "lng": -70.1988
  },
  "fa-los-taques": {
    "lat": 11.7571,
    "lng": -70.1797
  },
  "fa-falcon": {
    "lat": 11.9476,
    "lng": -69.921
  },
  "fa-colina": {
    "lat": 11.4578,
    "lng": -69.5637
  },
  "fa-silva": {
    "lat": 10.7931,
    "lng": -68.3255
  },
  "fa-monseñor-iturriza": {
    "lat": 10.9265,
    "lng": -68.2702
  },
  "fa-acosta": {
    "lat": 11.1698,
    "lng": -68.414
  },
  "fa-bolivar": {
    "lat": 11.1167,
    "lng": -69.7
  },
  "fa-buchivacoa": {
    "lat": 10.7741,
    "lng": -70.7388
  },
  "fa-cacique-manaure": {
    "lat": 10.9745,
    "lng": -68.5443
  },
  "fa-dabajuro": {
    "lat": 11.0234,
    "lng": -70.6791
  },
  "fa-democracia": {
    "lat": 11.0436,
    "lng": -70.229
  },
  "fa-federacion": {
    "lat": 10.8107,
    "lng": -69.5386
  },
  "fa-jacura": {
    "lat": 11.2166,
    "lng": -68.8567
  },
  "fa-mauroa": {
    "lat": 10.72,
    "lng": -71.0333
  },
  "fa-palmasola": {
    "lat": 10.6861,
    "lng": -68.4831
  },
  "fa-petit": {
    "lat": 11.1445,
    "lng": -69.6147
  },
  "fa-piritu": {
    "lat": 11.3551,
    "lng": -69.0755
  },
  "fa-san-francisco": {
    "lat": 11.1553,
    "lng": -68.7286
  },
  "fa-sucre": {
    "lat": 11.1333,
    "lng": -69.6333
  },
  "fa-tocopero": {
    "lat": 11.5124,
    "lng": -69.3145
  },
  "fa-union": {
    "lat": 10.8172,
    "lng": -69.2846
  },
  "fa-urumaco": {
    "lat": 11.2035,
    "lng": -70.2555
  },
  "fa-zamora": {
    "lat": 11.4901,
    "lng": -69.3447
  },
  "gu-juan-german-roscio": {
    "lat": 9.9094,
    "lng": -67.3601
  },
  "gu-leonardo-infante": {
    "lat": 9.2128,
    "lng": -66.004
  },
  "gu-francisco-de-miranda": {
    "lat": 8.9257,
    "lng": -67.4273
  },
  "gu-camaguan": {
    "lat": 8.1063,
    "lng": -67.6005
  },
  "gu-chaguaramas": {
    "lat": 9.3322,
    "lng": -66.2759
  },
  "gu-el-socorro": {
    "lat": 8.2456,
    "lng": -65.5569
  },
  "gu-jose-felix-ribas": {
    "lat": 9.2753,
    "lng": -65.7722
  },
  "gu-jose-tadeo-monagas": {
    "lat": 9.8605,
    "lng": -66.3803
  },
  "gu-juan-jose-rondon": {
    "lat": 9.1308,
    "lng": -66.3911
  },
  "gu-julian-mellado": {
    "lat": 9.3774,
    "lng": -67.0528
  },
  "gu-ortiz": {
    "lat": 9.5838,
    "lng": -67.3031
  },
  "gu-pedro-zaraza": {
    "lat": 9.3533,
    "lng": -65.4154
  },
  "gu-san-geronimo-guayabal": {
    "lat": 7.9953,
    "lng": -67.4037
  },
  "gu-san-jose-guaribe": {
    "lat": 9.8433,
    "lng": -65.816
  },
  "gu-santa-maria-ipire": {
    "lat": 8.8186,
    "lng": -65.3102
  },
  "va-vargas": {
    "lat": 10.6016,
    "lng": -66.9309
  },
  "la-iribarren": {
    "lat": 10.0672,
    "lng": -69.3224
  },
  "la-torres": {
    "lat": 10.17,
    "lng": -70.0688
  },
  "la-palavecino": {
    "lat": 10.0302,
    "lng": -69.2581
  },
  "la-moran": {
    "lat": 9.7885,
    "lng": -69.7932
  },
  "la-jimenez": {
    "lat": 9.9298,
    "lng": -69.6179
  },
  "la-crespo": {
    "lat": 10.2859,
    "lng": -69.1611
  },
  "la-andres-eloy-blanco": {
    "lat": 9.744,
    "lng": -69.659
  },
  "la-urdaneta": {
    "lat": 10.5771,
    "lng": -69.539
  },
  "la-simon-planas": {
    "lat": 9.8629,
    "lng": -69.0145
  },
  "me-libertador": {
    "lat": 8.5889,
    "lng": -71.1571
  },
  "me-alberto-adriani": {
    "lat": 8.6226,
    "lng": -71.6619
  },
  "me-andres-bello": {
    "lat": 8.7136,
    "lng": -71.445
  },
  "me-antonio-pinto-salinas": {
    "lat": 8.5,
    "lng": -71.6454
  },
  "me-aricagua": {
    "lat": 8.2213,
    "lng": -71.1354
  },
  "me-arzobispo-chacon": {
    "lat": 8.1243,
    "lng": -71.461
  },
  "me-campo-elias": {
    "lat": 8.5487,
    "lng": -71.2384
  },
  "me-caracciolo-parra": {
    "lat": 8.9739,
    "lng": -71.2708
  },
  "me-cardenal-quintero": {
    "lat": 8.8712,
    "lng": -70.6688
  },
  "me-guaraque": {
    "lat": 8.1544,
    "lng": -71.739
  },
  "me-julio-cesar-salas": {
    "lat": 9.1047,
    "lng": -71.0453
  },
  "me-justo-briceno": {
    "lat": 9.0358,
    "lng": -71.0143
  },
  "me-miranda": {
    "lat": 9.0069,
    "lng": -70.7281
  },
  "me-obispo-ramos": {
    "lat": 8.7689,
    "lng": -71.5527
  },
  "me-padre-noguera": {
    "lat": 7.7753,
    "lng": -71.4719
  },
  "me-pueblo-llano": {
    "lat": 8.9163,
    "lng": -70.6605
  },
  "me-rangel": {
    "lat": 8.7505,
    "lng": -70.9165
  },
  "me-rivas-davila": {
    "lat": 8.2535,
    "lng": -71.8269
  },
  "me-santos-marquina": {
    "lat": 8.6312,
    "lng": -71.0786
  },
  "me-sucre": {
    "lat": 8.5015,
    "lng": -71.3929
  },
  "me-tovar": {
    "lat": 8.3304,
    "lng": -71.753
  },
  "me-tulio-febres-cordero": {
    "lat": 9.1405,
    "lng": -71.0875
  },
  "me-zea": {
    "lat": 8.3601,
    "lng": -71.7628
  },
  "mi-sucre": {
    "lat": 10.4788,
    "lng": -66.8075
  },
  "mi-guaicaipuro": {
    "lat": 10.3455,
    "lng": -67.0411
  },
  "mi-baruta": {
    "lat": 10.4295,
    "lng": -66.8802
  },
  "mi-plaza": {
    "lat": 10.4705,
    "lng": -66.6123
  },
  "mi-zamora": {
    "lat": 10.4703,
    "lng": -66.5456
  },
  "mi-lander": {
    "lat": 10.1203,
    "lng": -66.7768
  },
  "mi-independencia": {
    "lat": 10.2354,
    "lng": -66.6674
  },
  "mi-urdaneta": {
    "lat": 10.1469,
    "lng": -66.8761
  },
  "mi-cristobal-rojas": {
    "lat": 10.2378,
    "lng": -66.8565
  },
  "mi-paz-castillo": {
    "lat": 10.3057,
    "lng": -66.6612
  },
  "mi-acevedo": {
    "lat": 10.2992,
    "lng": -66.3756
  },
  "mi-los-salias": {
    "lat": 10.3737,
    "lng": -66.9661
  },
  "mi-paez": {
    "lat": 10.319,
    "lng": -65.9771
  },
  "mi-chacao": {
    "lat": 10.4931,
    "lng": -66.8498
  },
  "mi-brion": {
    "lat": 10.486,
    "lng": -66.1081
  },
  "mi-el-hatillo": {
    "lat": 10.4268,
    "lng": -66.826
  },
  "mi-carrizal": {
    "lat": 10.3532,
    "lng": -67.0028
  },
  "mi-simon-bolivar": {
    "lat": 10.1766,
    "lng": -66.7505
  },
  "mi-buroz": {
    "lat": 10.3659,
    "lng": -66.1346
  },
  "mi-pedro-gual": {
    "lat": 10.1653,
    "lng": -65.6991
  },
  "mi-andres-bello": {
    "lat": 10.3025,
    "lng": -65.9941
  },
  "mo-maturin": {
    "lat": 9.736,
    "lng": -63.176
  },
  "mo-acosta": {
    "lat": 10.1151,
    "lng": -63.7231
  },
  "mo-aguasay": {
    "lat": 9.424,
    "lng": -63.731
  },
  "mo-bolivar": {
    "lat": 10.1107,
    "lng": -63.1031
  },
  "mo-caripe": {
    "lat": 10.1761,
    "lng": -63.4991
  },
  "mo-cedeno": {
    "lat": 9.8129,
    "lng": -63.6101
  },
  "mo-ezequiel-zamora": {
    "lat": 9.6872,
    "lng": -63.612
  },
  "mo-libertador": {
    "lat": 9.0054,
    "lng": -62.6399
  },
  "mo-piar": {
    "lat": 9.9333,
    "lng": -63.5
  },
  "mo-punceres": {
    "lat": 9.9711,
    "lng": -63.1956
  },
  "mo-santa-barbara": {
    "lat": 9.5757,
    "lng": -63.6371
  },
  "mo-sotillo": {
    "lat": 8.7012,
    "lng": -62.1991
  },
  "mo-uracoa": {
    "lat": 8.9968,
    "lng": -62.3516
  },
  "ne-marino": {
    "lat": 10.9602,
    "lng": -63.8496
  },
  "ne-garcia": {
    "lat": 10.9539,
    "lng": -63.9182
  },
  "ne-diaz": {
    "lat": 11.012,
    "lng": -63.9447
  },
  "ne-maneiro": {
    "lat": 10.9879,
    "lng": -63.8168
  },
  "ne-gomez": {
    "lat": 11.0685,
    "lng": -63.9248
  },
  "ne-tubores": {
    "lat": 10.899,
    "lng": -64.0982
  },
  "ne-marcano": {
    "lat": 11.0819,
    "lng": -63.9683
  },
  "ne-arismendi": {
    "lat": 11.0343,
    "lng": -63.8493
  },
  "ne-antolin-del-campo": {
    "lat": 11.1236,
    "lng": -63.8541
  },
  "ne-macanao": {
    "lat": 10.9679,
    "lng": -64.1987
  },
  "ne-villalba": {
    "lat": 10.79,
    "lng": -63.9919
  },
  "po-guanare": {
    "lat": 9.0421,
    "lng": -69.7427
  },
  "po-paez": {
    "lat": 9.5572,
    "lng": -69.2123
  },
  "po-araure": {
    "lat": 9.5784,
    "lng": -69.2172
  },
  "po-turen": {
    "lat": 9.2745,
    "lng": -68.9009
  },
  "po-ospino": {
    "lat": 9.2959,
    "lng": -69.4558
  },
  "po-esteller": {
    "lat": 9.3713,
    "lng": -69.2112
  },
  "po-sucre": {
    "lat": 9.3575,
    "lng": -69.9829
  },
  "po-guanarito": {
    "lat": 8.6971,
    "lng": -69.2088
  },
  "po-san-genaro": {
    "lat": 8.8455,
    "lng": -69.9806
  },
  "po-monseñor-unda": {
    "lat": 9.4344,
    "lng": -69.9474
  },
  "po-agua-blanca": {
    "lat": 9.6565,
    "lng": -69.1144
  },
  "po-san-rafael-onoto": {
    "lat": 9.6713,
    "lng": -68.9735
  },
  "po-santa-rosalia": {
    "lat": 9.0981,
    "lng": -69.0445
  },
  "po-papelon": {
    "lat": 8.9416,
    "lng": -69.4605
  },
  "su-sucre": {
    "lat": 10.4642,
    "lng": -64.1749
  },
  "su-bermudez": {
    "lat": 10.6625,
    "lng": -63.2497
  },
  "su-ribero": {
    "lat": 10.4948,
    "lng": -63.5505
  },
  "su-montes": {
    "lat": 10.2545,
    "lng": -63.9198
  },
  "su-arismendi": {
    "lat": 10.6985,
    "lng": -63.1116
  },
  "su-cruz-salmeron": {
    "lat": 10.5732,
    "lng": -64.2594
  },
  "su-valdez": {
    "lat": 10.5803,
    "lng": -62.2991
  },
  "su-benitez": {
    "lat": 10.4817,
    "lng": -63.1197
  },
  "su-andres-eloy-blanco": {
    "lat": 10.5006,
    "lng": -63.4186
  },
  "su-andres-mata": {
    "lat": 10.6645,
    "lng": -63.4042
  },
  "su-marino": {
    "lat": 10.5691,
    "lng": -62.5799
  },
  "su-bolivar": {
    "lat": 10.4505,
    "lng": -63.8975
  },
  "su-cajigal": {
    "lat": 10.5791,
    "lng": -62.8361
  },
  "su-mejia": {
    "lat": 10.4341,
    "lng": -63.8218
  },
  "su-libertador": {
    "lat": 10.5791,
    "lng": -63.1091
  },
  "ta-san-cristobal": {
    "lat": 7.7693,
    "lng": -72.2233
  },
  "ta-cardenas": {
    "lat": 7.8213,
    "lng": -72.22
  },
  "ta-junin": {
    "lat": 7.7046,
    "lng": -72.3581
  },
  "ta-bolivar": {
    "lat": 7.8258,
    "lng": -72.4364
  },
  "ta-ayacucho": {
    "lat": 8.0325,
    "lng": -72.2571
  },
  "ta-pedro-maria-urena": {
    "lat": 7.9177,
    "lng": -72.4474
  },
  "ta-torbes": {
    "lat": 7.6636,
    "lng": -72.2229
  },
  "ta-garcia-de-hevia": {
    "lat": 8.2406,
    "lng": -72.2652
  },
  "ta-fernandez-feo": {
    "lat": 7.5335,
    "lng": -71.9611
  },
  "ta-guasimos": {
    "lat": 7.835,
    "lng": -72.2321
  },
  "ta-jauregui": {
    "lat": 8.1314,
    "lng": -71.9796
  },
  "ta-independencia": {
    "lat": 7.8254,
    "lng": -72.3066
  },
  "ta-cordoba": {
    "lat": 7.6427,
    "lng": -72.2777
  },
  "ta-panamericano": {
    "lat": 8.3328,
    "lng": -72.0919
  },
  "ta-libertad": {
    "lat": 7.866,
    "lng": -72.314
  },
  "ta-libertador": {
    "lat": 7.6221,
    "lng": -71.5093
  },
  "ta-andres-bello": {
    "lat": 7.8553,
    "lng": -72.1831
  },
  "ta-uribante": {
    "lat": 8.0228,
    "lng": -71.7694
  },
  "ta-michelena": {
    "lat": 7.9581,
    "lng": -72.2352
  },
  "ta-samuel-dario": {
    "lat": 8.5121,
    "lng": -71.7876
  },
  "ta-lobatera": {
    "lat": 7.9297,
    "lng": -72.248
  },
  "ta-seboruco": {
    "lat": 8.1455,
    "lng": -72.0737
  },
  "ta-antonio-romulo-costa": {
    "lat": 8.1701,
    "lng": -72.1604
  },
  "ta-jose-maria-vargas": {
    "lat": 8.0698,
    "lng": -72.112
  },
  "ta-san-judas-tadeo": {
    "lat": 8.1514,
    "lng": -72.0739
  },
  "ta-sucre": {
    "lat": 7.9165,
    "lng": -72.0142
  },
  "ta-rafael-urdaneta": {
    "lat": 7.5402,
    "lng": -72.4239
  },
  "ta-francisco-de-miranda": {
    "lat": 7.9065,
    "lng": -71.927
  },
  "ta-simon-rodriguez": {
    "lat": 8.3389,
    "lng": -71.8556
  },
  "tr-valera": {
    "lat": 9.3162,
    "lng": -70.6095
  },
  "tr-bocono": {
    "lat": 9.2441,
    "lng": -70.2696
  },
  "tr-trujillo": {
    "lat": 9.3676,
    "lng": -70.4353
  },
  "tr-san-rafael-carvajal": {
    "lat": 9.3304,
    "lng": -70.5891
  },
  "tr-urdaneta": {
    "lat": 9.0618,
    "lng": -70.6039
  },
  "tr-pampan": {
    "lat": 9.4477,
    "lng": -70.4737
  },
  "tr-sucre": {
    "lat": 9.4372,
    "lng": -70.7805
  },
  "tr-carache": {
    "lat": 9.6235,
    "lng": -70.234
  },
  "tr-escuque": {
    "lat": 9.3006,
    "lng": -70.673
  },
  "tr-miranda": {
    "lat": 9.4754,
    "lng": -70.7402
  },
  "tr-candelaria": {
    "lat": 9.6177,
    "lng": -70.3956
  },
  "tr-rafael-rangel": {
    "lat": 9.3839,
    "lng": -70.7362
  },
  "tr-pampanito": {
    "lat": 9.4099,
    "lng": -70.4968
  },
  "tr-motatan": {
    "lat": 9.4529,
    "lng": -70.577
  },
  "tr-la-ceiba": {
    "lat": 9.4536,
    "lng": -70.9942
  },
  "tr-andres-bello": {
    "lat": 9.6217,
    "lng": -70.8083
  },
  "tr-bolivar": {
    "lat": 9.3808,
    "lng": -70.8156
  },
  "tr-monte-carmelo": {
    "lat": 9.1874,
    "lng": -70.8129
  },
  "tr-juan-vicente-campo-elias": {
    "lat": 9.3917,
    "lng": -70.0625
  },
  "tr-jose-felipe-marquez": {
    "lat": 9.7696,
    "lng": -70.6148
  },
  "ya-pena": {
    "lat": 10.0784,
    "lng": -69.1132
  },
  "ya-san-felipe": {
    "lat": 10.3392,
    "lng": -68.7393
  },
  "ya-bruzual": {
    "lat": 10.1674,
    "lng": -68.8958
  },
  "ya-nirgua": {
    "lat": 10.1518,
    "lng": -68.5715
  },
  "ya-independencia": {
    "lat": 10.3313,
    "lng": -68.7544
  },
  "ya-cocorote": {
    "lat": 10.2915,
    "lng": -68.7787
  },
  "ya-bolivar": {
    "lat": 10.562,
    "lng": -68.8592
  },
  "ya-veroes": {
    "lat": 10.4665,
    "lng": -68.5615
  },
  "ya-urachiche": {
    "lat": 10.1665,
    "lng": -68.9758
  },
  "ya-aristides-bastidas": {
    "lat": 10.2547,
    "lng": -68.8442
  },
  "ya-jose-antonio-paez": {
    "lat": 10.1265,
    "lng": -69.0344
  },
  "ya-sucre": {
    "lat": 10.2611,
    "lng": -68.8467
  },
  "ya-la-trinidad": {
    "lat": 10.2464,
    "lng": -68.7722
  },
  "ya-manuel-monge": {
    "lat": 10.5975,
    "lng": -68.6754
  },
  "zu-maracaibo": {
    "lat": 10.6634,
    "lng": -71.6209
  },
  "zu-san-francisco": {
    "lat": 10.5592,
    "lng": -71.6359
  },
  "zu-cabimas": {
    "lat": 10.3877,
    "lng": -71.4553
  },
  "zu-lagunillas": {
    "lat": 10.1978,
    "lng": -71.2922
  },
  "zu-mara": {
    "lat": 10.8203,
    "lng": -71.7559
  },
  "zu-colon": {
    "lat": 8.9994,
    "lng": -71.9239
  },
  "zu-machiques": {
    "lat": 10.0611,
    "lng": -72.5323
  },
  "zu-jesus-enrique-lossada": {
    "lat": 10.6183,
    "lng": -71.8316
  },
  "zu-baralt": {
    "lat": 9.7884,
    "lng": -71.0706
  },
  "zu-miranda": {
    "lat": 10.7092,
    "lng": -71.5254
  },
  "zu-rosario-de-perija": {
    "lat": 10.3237,
    "lng": -72.3152
  },
  "zu-la-canada": {
    "lat": 10.4161,
    "lng": -71.682
  },
  "zu-guajira": {
    "lat": 11.1238,
    "lng": -71.8676
  },
  "zu-sucre": {
    "lat": 9.2386,
    "lng": -71.17
  },
  "zu-santa-rita": {
    "lat": 10.5365,
    "lng": -71.5147
  },
  "zu-valmore-rodriguez": {
    "lat": 9.9541,
    "lng": -71.1252
  },
  "zu-simon-bolivar": {
    "lat": 10.2814,
    "lng": -71.3715
  },
  "zu-catatumbo": {
    "lat": 9.0607,
    "lng": -72.236
  },
  "zu-francisco-javier-pulgar": {
    "lat": 8.9593,
    "lng": -71.6087
  },
  "zu-jesus-maria-semprun": {
    "lat": 8.7581,
    "lng": -72.5363
  },
  "zu-almirante-padilla": {
    "lat": 10.961,
    "lng": -71.6468
  },
  "df-los-roques": {
    "lat": 11.9486,
    "lng": -66.6756
  }
};
