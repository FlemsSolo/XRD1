import * as THREE from 'three';
import { DRACOLoader } from 'three/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/jsm/utils/SkeletonUtils.js';

import { PolyNames } from  './DOM_Layer.js';
import { mixers } from  './PlaceObject.js';

// Load The GltfModels -------------------------------------------------------

const DracoDecoderPath = '../JS_Ext/ThreeJS/jsm/libs/draco/' ;

const ModelDir = "./assets/TheArchids/" ;
      
async function
LoadAsyncGltfObject(Path, Url)
  {
  const loader = new GLTFLoader().setPath( Path ) ;

  const GltfData = loader.loadAsync(Url) ; //GltfData.UserData.Url = Url ;
      
  return GltfData ;
  }

async function 
LoadObjects(WholeObjGrp) 
	{
	const draco = new DRACOLoader() ;
	draco.setDecoderPath(DracoDecoderPath) ;

	// Load Archimedians + Platonic ---------------------------------------------

	const CallArr = [] ;

	for (let t = 0 ; t < PolyNames.length ; t++)
		{
		const SceneName = 'Scene'+(t < 10 ? '0' : '')+t+'.glb' ;
		CallArr.push(LoadAsyncGltfObject(ModelDir, SceneName)) ;
		}

	// Wait For All Things To Be Loaded  --------------------------------------
  	
  const LoadedThing = await Promise.all(CallArr);

	// Now We Can Play With The Meshes -----------------------------------------------
	console.log(LoadedThing) ;

	for (let t = 0 ; t < PolyNames.length ; t++)
		{
		let LeObj ;
		if (t < (PolyNames.length - 1)) // Last One Is Animated
			{
		  LeObj = LoadedThing[t].scene.children[0].clone() ;
			LeObj.userData.Animated = false ;

			LeObj.add(new THREE.BoxHelper( LeObj, 0xffff00 )) ;
		  LeObj.children[0].visible = false ;
		  LeObj.scale.setScalar( 0.5 ) ; // Global Scale
			}

		if (t === (PolyNames.length - 1)) // Last One Is Animated
			{
			LeObj = SkeletonUtils.clone( LoadedThing[t].scene );
			LeObj.userData.Animated = true ;

			const s = 5;
			LeObj.scale.set( s, s, s );

			//const mixer = new THREE.AnimationMixer( LeObj );
			//mixer.clipAction( LoadedThing[t].animations[ 0 ] )
			//	.setDuration( 1 ).play();
			//mixers.push( mixer );
			}

		WholeObjGrp.push(LeObj) ;
		} 

	console.log("WholeObjGrp", WholeObjGrp) ;
	}
  
// ----------------------------------------------------------------------

export default LoadObjects ;

// ----------------------------------------------------------------------
