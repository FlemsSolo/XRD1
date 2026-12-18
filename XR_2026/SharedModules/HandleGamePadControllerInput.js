import * as THREE from 'three';

import { Globs } from 'Shared/Globs.js';

  // Dont Erase Fishing Yet !
//import { FishingController, StartFishing, EndFishing } from './FishingController.js' ;

// ------------------------------------------------------------------------------------
// Handle VR Controllers GamePad ---------------------------------------------
// ------------------------------------------------------------------------------------

// GamePad Stuff ------------------------------------------------------------

const tempVec = new THREE.Vector3(); // Helper Vector
    
// The Map object holds key-value pairs and remembers the original insertion order of the keys. ES6

const prevGamePads = new Map();

// EventTarget is a DOM interface implemented by objects that can receive events and may have listeners for them.
const TheGamePad = new EventTarget();

const TpadSlack = 0.1 ;

function 
dispatchEvent(type, detail) 
  {
  const specificEvent = new CustomEvent(type, { detail });

  const generalDetail = { type };
  
  // The Object.assign() method copies all enumerable own properties from one
  // or more source objects to a target object. It returns the modified target object. 
  // So generalDetail contains : 
  // { type, value, ThisInputSource, controller, data }
  Object.assign(generalDetail, detail);
  
  // generalEvent Is Sent To The TextPanel Via GamePad Object
  const generalEvent = new CustomEvent('gamepadInteraction', { detail: generalDetail });

  TheGamePad.dispatchEvent(specificEvent);
  TheGamePad.dispatchEvent(generalEvent);
  }

// GamePad Call Back ---------------------------------------------------------

function
GamePadCallBack(timestamp, delta) 
  {
  const session = Globs.renderer.xr.getSession();
  if (!session) return ;
  
  let i = 0;

  //console.log("session.inputSources : ", session.inputSources) ;
  if (session.inputSources === null || session.inputSources.length === 0)
    {
    console.log("No inputSources in session : ", session) ;
    return ;
    }

// -------------------------------------------------------------------------
// Interpret GameController ------------------------------------------------

// session.inputSources Returns a list of this session's XRInputSources, 
// each representing an input device used to control the camera and/or scene.

  for (const ThisInputSource of session.inputSources) 
    {
    // If We Don't Have A GamePad Object continue ;
    if (!ThisInputSource.gamepad) continue;

    const controller = Globs.renderer.xr.getController(i++);
    
    const Handedness = ThisInputSource.handedness ;
    
    const old = prevGamePads.get(ThisInputSource);
    
    const data = 
      {
      // Filter Out The value member Of The Array Of GamepadButton Objects
      buttons: ThisInputSource.gamepad.buttons.map(b => b.value),
      // slice Is A Fast Way Of Copying An Array ( axes )
      axes: ThisInputSource.gamepad.axes.slice(0)
      };

    if (old) 
      {
      data.buttons.forEach(
      (value, idx) =>
        {
        // If Value Has Changed
        if (value !== old.buttons[idx]) 
          {
          if (value === 1) 
            {
            dispatchEvent(`button${idx}Down`, { value, ThisInputSource, controller, data, idx, Handedness });
            } 
          else 
            {
            dispatchEvent(`button${idx}Up`, { value, ThisInputSource, controller, data, idx, Handedness });
            }
          }
        });

      data.axes.forEach((value, idx) =>
        {
        // If Value Has Changed
        if (value !== old.axes[idx]) 
          {
          dispatchEvent(`axes${idx}Move`, { value, ThisInputSource, controller, data, idx, Handedness });

          if (old.axes[idx] === 0) 
            {
            dispatchEvent(`axes${idx}MoveStart`, { value, ThisInputSource, controller, data, idx, Handedness });
            }

          if (Math.abs(old.axes[idx]) < 0.5 && Math.abs(value) > 0.5) 
            {
            dispatchEvent(`axes${idx}MoveMiddle`, { value, ThisInputSource, controller, data, idx, Handedness });
            }
          
          if (value === 0) 
            {
            dispatchEvent(`axes${idx}MoveEnd`, { value, ThisInputSource, controller, data, idx, Handedness });
            }
          }
        });
      } // If Old
    else
      {
      // Use The First Frame To Get Info About Controllers & Session
      console.log("Session", session) ;
      }
    
    prevGamePads.set(ThisInputSource, data);
    } // End Of For session.inputSources
  } // End Of GamePadCallBack()

// -------------------------------------------------------------------------
// Handle Move And Camera Rotation ------------------------------------------

function 
TPadXmove({detail}) 
  {console.log("detail.value",detail.value);
  const LastSelObj = Globs.LastSelObj ;

  if (LastSelObj !== null) // && Globs.Squeezing) 
    {
    if (Globs.Squeezing)
      {
      // Rotate Object left On z-axis
      if (detail.value > TpadSlack) 
        {
        LastSelObj.rotation.z -= Globs.QuarterPi * 0.5 ;
        }
      // Rotate Object right On z-axis
      if (detail.value < -TpadSlack) 
        {
        LastSelObj.rotation.z += Globs.QuarterPi * 0.5 ;
        }
      }
    else
      {
      // Rotate Object left On y-axis
      if (detail.value > TpadSlack) 
        {
        LastSelObj.rotation.y -= Globs.QuarterPi * 0.5 ;
        }
      // Rotate Object right
      if (detail.value < -TpadSlack) 
        {
        LastSelObj.rotation.y += Globs.QuarterPi * 0.5 ;
        }
      }
    }
  else
    {
    // Dont Erase Fishing Yet !
    //if (FishingController !== null) return ;

    // Rotate Camera Group left
    if (detail.value > TpadSlack) 
      {
      Globs.CameraGroup.rotation.y -= Globs.QuarterPi ; //console.log("-RotY") ;
      }
    // Rotate Camera Group right
    if (detail.value < -TpadSlack) 
      {
      Globs.CameraGroup.rotation.y += Globs.QuarterPi ; //console.log("RotY") ;
      }
    }
  }

function 
TPadYmove({detail}) 
  {
  // getWorldDirection(v) returns a vector representing 
  // the ("look") direction of the 3D object in world space.

  Globs.camera.getWorldDirection(tempVec) ;
  let MzVec = new THREE.Vector3() ;

  if (Globs.Squeezing) //Squeeze To Move Up / Down
    { // Move Up / Down Capsule & CamGroup
    let UpVec = new THREE.Vector3();
    UpVec = Globs.CameraGroup.up.clone() ;
    let transFact = -3 ;

    if (detail.value > TpadSlack) // Pin Forward
      transFact = -3 ;
    if (detail.value < -TpadSlack) // Pin Forward
      transFact = 3 ;

    Globs.CameraGroup.position.add( UpVec.multiplyScalar(transFact) );
    }
  else
    {  // Move Forward / Back Capsule & CamGroup
    if (detail.value > TpadSlack)
      {
      MzVec.copy(tempVec.setY(0).multiplyScalar(-1)) ;
      }
    if (detail.value < -TpadSlack) // Pin Forward
      {
      MzVec.copy(tempVec.setY(0).multiplyScalar(1)) ;

  // Dont Erase Fishing Yet !
  /*    const line = detail.controller.getObjectByName( 'line' );
      line.visible = false ;
      StartFishing.bind(detail.controller)();*/
      }

    Globs.CameraGroup.position.add( MzVec );  
    } 
  }

function 
TPadYmoveEnd({detail}) 
  {
  const line = detail.controller.getObjectByName( 'line' );
  line.visible = true ;
  // Dont Erase Fishing Yet !
  //EndFishing.bind(detail.controller)(); // onSelectEnd
  }
  
// -------------------------------------------------------------------------  
// Assign Events To Controllers --------------------------------------------

// axes0 == Prim TouchPad X
// axes2 == Prim ThumbStick X
TheGamePad.addEventListener('axes0MoveMiddle', TPadXmove, true);
TheGamePad.addEventListener('axes2MoveMiddle', TPadXmove, true);

// axes1 == Prim TouchPad Y
// axes3 == Prim ThumbStick Y
TheGamePad.addEventListener('axes1MoveMiddle', TPadYmove, true);
TheGamePad.addEventListener('axes3MoveMiddle', TPadYmove, true);
    
TheGamePad.addEventListener('axes1MoveEnd', TPadYmoveEnd, true);
TheGamePad.addEventListener('axes3MoveEnd', TPadYmoveEnd, true);

const ButArr = ['Trigger', 'Squeeze', 'TouchPad', 'ThumbStick', 'A', 'B'] ;
const AxesArr = ['TouchX', 'TouchY', 'StickX', 'StickY'] ;

/* Helper On Controller Pad. Maybe Usefull In Future
function
HandleGP(event) 
  {
  const session = Globs.renderer.xr.getSession() ;
  const Etype = event.detail.type ;
  const Eval = (event.detail.value).toFixed(2) ;
  const Eidx = event.detail.idx ;
  const Ehand = event.detail.Handedness ;
  const TPTextSize = Globs.TPConsolePlane.TPTextSize ;
    
  Globs.TPConsolePlane.TPwriteText(session.inputSources.length+" Inputs ", new THREE.Vector2( 10, 10 + 0 * TPTextSize ), true);

  Globs.TPConsolePlane.TPwriteText(Ehand+" Hand", new THREE.Vector2( 10, 10 + 2 * TPTextSize ), false);
    
  if (Etype.startsWith("button"))
    {
    const GPtype = ButArr[Eidx] ;
    if (Etype.endsWith("Up"))
      Globs.TPConsolePlane.TPwriteText(`${GPtype} ${Etype} ${Eval}`, new THREE.Vector2( 10, 10 + 3 * TPTextSize ), false);
    else
      Globs.TPConsolePlane.TPwriteText(`${GPtype} ${Etype} ${Eval}`, new THREE.Vector2( 10, 10 + 4 * TPTextSize ), false);
    }
  else
    {
    const GPtype = AxesArr[Eidx] ;
    if (Etype.endsWith("Move"))
      Globs.TPConsolePlane.TPwriteText(`${GPtype} ${Etype} ${Eval}`, new THREE.Vector2( 10, 10 + 5 * TPTextSize ), false);
    else if (Etype.endsWith("MoveEnd"))
      Globs.TPConsolePlane.TPwriteText(`${GPtype} ${Etype} ${Eval}`, new THREE.Vector2( 10, 10 + 6 * TPTextSize ), false);
    else
      Globs.TPConsolePlane.TPwriteText(`${GPtype} ${Etype} ${Eval}`, new THREE.Vector2( 10, 10 + 7 * TPTextSize ), false);
    }
  }
*/

// -------------------------------------------------------------------------   
export { GamePadCallBack, TPadXmove, TPadYmove, TPadYmoveEnd } ;
