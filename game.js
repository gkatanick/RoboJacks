// user hand, dealer hand, deck id, check card number, count total of cards, remaining cards in deck
let uHand, dHand, deck, check, count, remaining, pC, dC;
// called at start of new deck/tab
function startGame() {
    // disables new game button
    let b=document.getElementById("b");
    b.setAttribute("disabled", "");
    // Call API for new deck and deal 2 cards to each player
    // API from http://deckofcardsapi.com/
    $.getJSON("https://deckofcardsapi.com/api/deck/new/draw/?count=4",function(data){
        // Assign cards to hands
        uHand = [data.cards[0].code, data.cards[1].code];
        console.log(uHand);
        dHand = [data.cards[2].code, data.cards[3].code];
        console.log(dHand);
        deck = data.deck_id;
        console.log(deck);
        remaining = data.remaining;
        console.log(remaining);
        //check user's hand for win conditions
        countCards(uHand);
        countCards(dHand);
        checkCards(pC);
        //update count to current hand total
        document.getElementsByTagName("h6")[1].innerHTML = "Count:" + pC;
        //show user hand
        for(i=0; i<=1; ++i){
            var im = document.createElement("img");
            im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + uHand[i] + ".png");
            document.getElementsByClassName("hand")[0].appendChild(im);
        }
        //show first dealer card
        var im = document.createElement("img");
        im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + dHand[0] + ".png");
        document.getElementsByClassName("table")[0].appendChild(im);
    })
    //create hit button
    let butt = document.createElement("button");
    butt.setAttribute("type", "button");
    butt.setAttribute("onclick", "drawCard(uHand)");
    butt.innerHTML = "Hit";
    document.getElementById("button").appendChild(butt);
    //create hold button
    butt = document.createElement("button");
    butt.setAttribute("type", "button");
    butt.setAttribute("onclick", "hold()");
    butt.innerHTML = "Hold";
    document.getElementById("button").appendChild(butt);
    return;
}
// called to draw cards for both the player and the dealer and the hand instance is passed
// player is called by hit and dealer is only called by hold conditions
function drawCard(hand){
    // draws a new card from the current deck
    let url = "https://deckofcardsapi.com/api/deck/" + deck + "/draw/?count=1";
    $.getJSON(url,function(data){
        let card = data.cards[0].code;
        // adds card to hand
        hand.push(card);
        console.log("just added a card into this hand: " + hand);
        countCards(hand);
        // if the it is the user drawing, the image is added and win conditions are checked
        if(hand == uHand){
            var im = document.createElement("img");
            im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + card + ".png");
            document.getElementsByClassName("hand")[0].appendChild(im);
            document.getElementsByTagName("h6")[1].innerHTML = "Count:" + pC;
            checkCards();
        }
        // if it is the dealer drawing, it will also add an image of the card
        else if(hand == dHand){
            var im = document.createElement("img");
            im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + card + ".png");
            document.getElementsByClassName("table")[0].appendChild(im);
            hold();
        }
        remaining = data.remaining;
    })
    return;
}
// called by hold button
function hold() {
    console.log('here is what I think the dealer has: '+dC)
    // when the dealer hand is less than 17 due to blackjack rules, they must draw until they have 17 or more
    if (dC < 17) {
        drawCard(dHand);
    }
    else if (dC <= pC || dC > 21) {
        win();
    }
    else (loss());

}
// win scenario
function win(){
    // posts a congrats message to the player
    let w = document.createElement("h2");
    w.innerHTML = "Congrats! You beat RoboJack!";
    document.getElementsByTagName("header")[0].appendChild(w);
    // calls the end of game function
    end();
    return;
}
// loss scenario
function loss(){
    // posts a loss message to the player
    let l = document.createElement("h2");
    l.innerHTML = "You lost to RoboJack.  Better luck next time!";
    document.getElementsByTagName("header")[0].appendChild(l);
    // calls the end of game function
    end();
    return;
}
// end of game scenario
function end(){
    // changes start game button to newGame
    let b=document.getElementById("b");
    b.setAttribute("onclick", "newGame()");
    b.removeAttribute("disabled");
    // removes other buttons
    b = document.getElementById("button");
    for(let i=0; i<2; ++i){
        b.removeChild(b.lastElementChild);
    }
    // reveals dealer hand
    document.getElementsByTagName("h6")[0].innerHTML = "Count:" + dC;
    document.getElementById("cardback").setAttribute("src", "https://deckofcardsapi.com/static/img/" + dHand[1] + ".png");
    return;
}
// next game secenario
function newGame(){
    // remove previous game content
    pC = 0;
    dC = 0;
    let uCount = ++uHand.length;
    let dCount = dHand.length;
    let hand = document.getElementsByClassName("hand")[0];
    let table = document.getElementsByClassName("table")[0];
    for(let i=1; i<uCount; ++i){
        hand.removeChild(hand.lastElementChild);
    }
    for(let i=0; i<dCount; ++i){
        table.removeChild(table.lastElementChild);
    }
    document.getElementsByTagName("h6")[0].innerHTML = "Count:";
    document.getElementsByTagName("header")[0].removeChild(document.getElementsByTagName("header")[0].lastElementChild);
    // add cardback image back
    im = document.createElement("img");
    im.setAttribute("src", "https://deckofcardsapi.com/static/img/back.png");
    im.setAttribute("id", "cardback");
    document.getElementsByClassName("table")[0].appendChild(im);
    // if not enough cards are left, a new deck will be obtained with start game
    if(remaining <= 9){
        startGame();
        return;
    }
    else{
        // most code is copied from startGame and modified to use the rest of the deck
        let b=document.getElementById("b");
        b.setAttribute("disabled", "");
        // get hands from existing deck id
        $.getJSON("https://deckofcardsapi.com/api/deck/" + deck + "/draw/?count=4",function(data){
            uHand = [data.cards[0].code, data.cards[1].code];
            console.log(uHand);
            dHand = [data.cards[2].code, data.cards[3].code];
            console.log(dHand);
            deck = data.deck_id;
            console.log(deck);
            remaining = data.remaining;
            console.log(remaining);
            // count and check user hand
            countCards(uHand);
            countCards(dHand);
            checkCards();
            // update user hand counter
            document.getElementsByTagName("h6")[1].innerHTML = "Count:" + pC;
            // add images of player cards to hand
            for(i=0; i<=1; ++i){
                var im = document.createElement("img");
                im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + uHand[i] + ".png");
                document.getElementsByClassName("hand")[0].appendChild(im);
            }
            // add image of dealers first card
            var im = document.createElement("img");
            im.setAttribute("src", "https://deckofcardsapi.com/static/img/" + dHand[0] + ".png");
            document.getElementsByClassName("table")[0].appendChild(im);
        })
        //create hit button
        let butt = document.createElement("button");
        butt.setAttribute("type", "button");
        butt.setAttribute("onclick", "drawCard(uHand)");
        butt.innerHTML = "Hit";
        document.getElementById("button").appendChild(butt);
        //create hold button
        butt = document.createElement("button");
        butt.setAttribute("type", "button");
        butt.setAttribute("onclick", "hold()");
        butt.innerHTML = "Hold";
        document.getElementById("button").appendChild(butt);
        return;
    }
}
// count cards according to card value from passed hand instance
function countCards(hand){
    var count = 0;
    let handLen = hand.length;
    // go through array of hand to find value of cards
    for(i=0; i<handLen; ++i){
        // get value substring from card code
        let value = hand[i].slice(0,1);
        // switch statement to identify card value
        switch(value){
            // sets 10-K equal to 10
            case "0":
            case "J":
            case "Q":
            case "K":
                count += 10;
            break;
            // runs through Ace scenarios to see if 1 or 11 should be used
            case "A":
                if(handLen == 2){
                    count+=11;
                }
                else if(count <= 10 && handLen-1 == i){
                    count += 11;
                }
                else if(i == 1 && handLen == 2){
                    count += 11;
                }
                else{
                    ++count;
                }
            break;
            // default value sets substring to an integer and adds it to count (ie "1"->1)
            default:
                count += parseInt(value);
        }
    }
    if (hand == uHand) {
        pC = count;
    }
    if (hand == dHand) {
        dC = count;
    }
    return count;
}
// check win conditions with count of hand being passed
function checkCards(){
    // if hand count is 21, then that is a win
    if (pC == 21) {
        win();
    }
    // if hand count surpasses 21, that is a loss
    else if(pC>21){
        loss();
    }
    // if neither condition is met, the game continues
    else{
        return;
    }
}
